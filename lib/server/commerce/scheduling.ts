import "server-only"
import { isDeepStrictEqual } from "node:util"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { normalizePublicUrl } from "@/lib/server/public-html"
import { adSkus, DAY, isAd, type AdSku } from "@/lib/commerce/catalog"
import {
  bookingDates,
  creativeSchema,
  defaultCreative,
  targetsFor,
  firstAvailable,
  type PromotionProduct,
} from "@/lib/commerce/creative"
import { launchDay } from "@/lib/products/launch"
import {
  audit,
  CommerceError,
  consume,
  lockProduct,
  mode,
  paidUse,
  restore,
  type Tx,
} from "./ledger"
import type { Prisma } from "@/lib/vendor/prisma/client"

export async function ownedProducts(
  userId: string,
  db: Pick<Tx, "product"> = prisma,
  id?: string,
): Promise<PromotionProduct[]> {
  const rows = await db.product.findMany({
    where: { id, userId, status: "published", user: { status: "active" } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      logo: true,
      websiteUrl: true,
      tagline: true,
      bannerImage: true,
      ProductMedia: {
        select: { imageUrl: true },
        take: 8,
        orderBy: { createdAt: "asc" },
      },
      category: { select: { slug: true, name: true } },
      categories: {
        select: { category: { select: { slug: true, name: true } } },
      },
      keywordIndex: {
        select: { slug: true, keyword: true },
        where: { productStatus: "published" },
      },
    },
  })
  return rows.map(
    ({
      category,
      categories,
      keywordIndex,
      ProductMedia,
      bannerImage,
      ...p
    }) => ({
      ...p,
      websiteUrl: /^https?:\/\//i.test(p.websiteUrl)
        ? p.websiteUrl
        : "https://" + p.websiteUrl,
      images: [
        ...new Set(
          [bannerImage, ...ProductMedia.map((m) => m.imageUrl)].filter(
            (s): s is string => !!s,
          ),
        ),
      ],
      categories: [
        ...new Map(
          [category, ...categories.map((c) => c.category)].map((c) => [
            c.slug,
            c,
          ]),
        ).values(),
      ],
      keywords: keywordIndex.map((k) => ({ name: k.keyword, slug: k.slug })),
    }),
  )
}

export async function reservations(
  where: Prisma.AdCampaignWhereInput,
  now: Date,
  db: Pick<Tx, "adCampaign"> = prisma,
) {
  const rows = await db.adCampaign.findMany({
    where: {
      ...where,
      status: { in: ["approved", "pending"] },
      endsAt: { gt: now },
    },
    select: {
      sku: true,
      target: true,
      position: true,
      startsAt: true,
      endsAt: true,
    },
  })
  return rows.map(({ sku, target, position, startsAt, endsAt }) => ({
    sku,
    target,
    position,
    start: launchDay(startsAt),
    end: launchDay(endsAt),
  }))
}

const booking = z.object({
  sku: z.enum(adSkus),
  productId: z.string().min(1).max(128),
  target: z.string().max(256),
  start: z.iso.date(),
  requestId: z.uuidv4(),
  creative: z.unknown(),
})

export function checkedCreative(p: PromotionProduct, sku: AdSku, raw: unknown) {
  const parsed = creativeSchema
    .omit({ search: true })
    .safeParse(sku === "billboard" ? raw : defaultCreative(p))
  if (!parsed.success)
    throw new CommerceError(
      "Use a valid headline, button label and HTTPS destination.",
    )
  const c = parsed.data
  let url: URL
  try {
    url = normalizePublicUrl(c.destination)
    const site = normalizePublicUrl(p.websiteUrl)
    if (url.origin !== site.origin || url.protocol !== "https:") throw Error()
  } catch {
    throw new CommerceError(
      "Link to an HTTPS page on this product’s own website.",
    )
  }
  if (c.image && !p.images.includes(c.image))
    throw new CommerceError("Choose an image from the product gallery.")
  if (
    [c.headline, c.description, c.cta].some((t) =>
      /[<>\p{Cc}\p{Cf}]|https?:\/\//iu.test(t),
    )
  )
    throw new CommerceError("Use plain text without links in your ad copy.")
  return {
    ...c,
    name: p.name,
    logo: p.logo,
    destination: url.href,
    ...(sku === "search"
      ? {
          search: {
            slug: p.slug,
            tagline: p.tagline,
            keywords: p.keywords.map((k) => k.name).sort(),
          },
        }
      : {}),
  }
}

export async function scheduleAd(member: string, raw: unknown) {
  const result = booking.safeParse(raw)
  if (!result.success)
    throw new CommerceError("Check your product and start date.")
  const { sku, productId, start, target, requestId, creative } = result.data
  const reference = "ad/" + member + "/" + requestId
  return prisma.$transaction(async (tx) => {
    await lockProduct(tx, productId, member)
    const [p] = await ownedProducts(member, tx, productId)
    if (
      !p ||
      (sku === "keyword" || sku === "category"
        ? !targetsFor(p, sku).some((t) => t.slug === target)
        : !!target)
    )
      throw new CommerceError("Choose a target from this product’s listing.")
    const snapshot = checkedCreative(p, sku, creative)
    await tx.$queryRaw`SELECT sku FROM "CommerceOffer" WHERE sku=${sku} FOR UPDATE`
    const existing = await tx.commerceUse.findUnique({
      where: { reference },
      select: { campaign: { select: { id: true } } },
    })
    if (existing?.campaign) return existing.campaign.id
    const now = new Date()
    if (!bookingDates(now).includes(start))
      throw new CommerceError("Choose an available future date.")
    const offer = await tx.commerceOffer.findUniqueOrThrow({ where: { sku } })
    const [use] = await consume(tx, member, productId, sku, [reference])
    const startsAt = new Date(start),
      endsAt = new Date(startsAt.getTime() + use.days * DAY)
    const overlaps = {
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
      status: { in: ["pending", "approved"] },
    } satisfies Prisma.AdCampaignWhereInput
    const active = await tx.adCampaign.findFirst({
      where: {
        productId,
        ...overlaps,
        ...(sku === "category" || sku === "keyword" || sku === "search"
          ? { sku, target }
          : { sku: { in: ["promoted", "billboard", "homepage"] } }),
      },
    })
    if (active)
      throw new CommerceError(
        "This product already has a promotion in that placement or feed during those dates.",
      )
    const taken = await reservations(
      { sku, target, startsAt: { lt: endsAt } },
      startsAt,
      tx,
    )
    const position = firstAvailable(
      taken,
      sku,
      target,
      start,
      use.days,
      offer.capacity,
    )
    if (!position)
      throw new CommerceError("That slot was just taken. Choose another date.")
    const ad = await tx.adCampaign.create({
      data: {
        productId,
        sku,
        target,
        position,
        startsAt,
        endsAt,
        useId: use.id,
        creative: snapshot,
      },
    })
    await audit(tx, member, ad.id, "campaign.requested", {
      sku,
      start,
      target,
      position,
    })
    return ad.id
  })
}

export async function decideAd(
  actor: string,
  id: string,
  action: "cancel" | "approve" | "decline",
  note: string,
) {
  return prisma.$transaction(async (tx) => {
    const ad = await tx.adCampaign.findFirst({
      where: { id, use: paidUse() },
      include: { use: { include: { line: { include: { order: true } } } } },
    })
    const owner = ad?.use.line.order.userId
    if (
      !ad ||
      !owner ||
      !isAd(ad.sku) ||
      (action === "cancel" ? actor !== owner : actor === owner)
    )
      throw new CommerceError("You cannot change this campaign.")
    if (action === "decline" && !note.trim())
      throw new CommerceError("Give the maker a reason for the decision.")
    const now = new Date()
    if (action === "approve") {
      if (!ad.productId) throw new CommerceError("The product is unavailable.")
      const [p] = await ownedProducts(owner, tx, ad.productId)
      if (
        !p ||
        (ad.target && !targetsFor(p, ad.sku).some((t) => t.slug === ad.target))
      )
        throw new CommerceError("The product or target is unavailable.")
      const checked = checkedCreative(p, ad.sku, ad.creative)
      const original = creativeSchema.parse(ad.creative)
      if (!isDeepStrictEqual(checked, original))
        throw new CommerceError(
          "The listing changed. Return this slot for a fresh request.",
        )
    }
    const status =
      action === "cancel"
        ? "cancelled"
        : action === "approve"
          ? "approved"
          : "declined"
    const updated = await tx.adCampaign.updateMany({
      where: {
        id,
        ...(action === "cancel"
          ? {
              OR: [
                { status: "pending" },
                { status: "approved", startsAt: { gt: now } },
              ],
            }
          : {
              status: "pending",
              ...(action === "approve" ? { startsAt: { gt: now } } : {}),
            }),
      },
      data: {
        status,
        reviewedBy: action === "cancel" ? null : actor,
        feedback: note.slice(0, 500) || null,
      },
    })
    if (!updated.count)
      throw new CommerceError("This booking changed or has already started.")
    if (status !== "approved") await restore(tx, ad.useId, status)
    await audit(tx, actor, id, "campaign." + status, {
      note: note.slice(0, 500),
    })
  })
}

export async function campaignHistory(userId: string) {
  const rows = await prisma.adCampaign.findMany({
    where: { use: { line: { order: { userId, providerMode: mode() } } } },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      sku: true,
      target: true,
      startsAt: true,
      endsAt: true,
      status: true,
      feedback: true,
      creative: true,
      use: {
        select: { line: { select: { order: { select: { state: true } } } } },
      },
    },
  })
  const ids = rows.map((a) => a.id)
  const [views, clicks] = await Promise.all(
    [true, false].map((view) =>
      prisma.adMetric.groupBy({
        by: ["campaignId"],
        where: {
          campaignId: { in: ids },
          ...(view ? { viewed: true } : { clicked: true }),
        },
        _count: true,
      }),
    ),
  )
  return rows.map((a) => ({
    ...a,
    creative: creativeSchema.parse(a.creative),
    views: views.find((v) => v.campaignId === a.id)?._count ?? 0,
    clicks: clicks.find((v) => v.campaignId === a.id)?._count ?? 0,
  }))
}
