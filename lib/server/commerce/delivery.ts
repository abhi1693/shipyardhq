import "server-only"
import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto"
import { z } from "zod"
import prisma from "@/lib/prisma"
import { adSkus } from "@/lib/commerce/catalog"
import { creativeSchema } from "@/lib/commerce/creative"
import type { SearchPlacement } from "@/lib/server/search/discovery-results"
import { paidUse } from "./ledger"

const querySchema = z.object({
  sku: z.enum(adSkus),
  target: z.string().max(256).default(""),
  exclude: z.string().max(256).optional(),
})
const eventSchema = z.object({
  id: z.string().min(1).max(128),
  token: z.string().regex(/^\d{13}\.[a-f0-9]{32}\.[a-f0-9]{64}$/),
  event: z.enum(["click", "view"]),
})
const lifetime = 30 * 60 * 1000
const active = (now: Date) => ({
  status: "approved" as const,
  startsAt: { lte: now },
  endsAt: { gt: now },
  use: paidUse(),
  product: {
    status: "published" as const,
    user: { status: "active" as const },
  },
})
const eligibility = {
  product: { select: { id: true, userId: true, websiteUrl: true } },
  use: {
    select: {
      productId: true,
      line: { select: { sku: true, order: { select: { userId: true } } } },
    },
  },
  id: true,
  displayKey: true,
  creative: true,
  endsAt: true,
  sku: true,
} as const
function signature(key: string, id: string, stamp: string) {
  return createHmac("sha256", key)
    .update(id + "." + stamp)
    .digest()
}

function ticket(
  { id, displayKey }: { id: string; displayKey: string },
  now: Date,
) {
  const stamp = String(now.getTime()) + "." + randomBytes(16).toString("hex")
  return {
    id,
    token: stamp + "." + signature(displayKey, id, stamp).toString("hex"),
  }
}

export async function getSearchPlacements(
  slugs?: string[],
  now = new Date(),
): Promise<SearchPlacement[]> {
  if (slugs?.length === 0) return []
  const filter = active(now)
  const rows = await prisma.adCampaign.findMany({
    where: {
      ...filter,
      sku: "search",
      product: { ...filter.product, ...(slugs ? { slug: { in: slugs } } : {}) },
    },
    select: {
      ...eligibility,
      product: {
        select: {
          ...eligibility.product.select,
          name: true,
          tagline: true,
          slug: true,
          keywordIndex: {
            where: { productStatus: "published" },
            select: { keyword: true },
          },
        },
      },
    },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  })
  return rows.flatMap((row) => {
    const { product: p, use } = row
    const creative = creativeSchema.safeParse(row.creative).data
    if (
      !p ||
      p.id !== use.productId ||
      p.userId !== use.line.order.userId ||
      row.sku !== use.line.sku ||
      !creative?.search ||
      creative.search.slug !== p.slug ||
      creative.name !== p.name ||
      creative.search.tagline !== p.tagline
    )
      return []
    const current = new Set(p.keywordIndex.map((k) => k.keyword))
    return [
      {
        ...ticket(row, now),
        endsAt: row.endsAt.getTime(),
        name: p.name,
        tagline: p.tagline,
        slug: p.slug,
        keywords: creative.search.keywords.filter((k) => current.has(k)),
      },
    ]
  })
}

export async function getPlacements(input: unknown, now = new Date()) {
  const parsed = querySchema.safeParse(input)
  if (!parsed.success) return []
  const { sku, target, exclude } = parsed.data
  if (
    sku === "search" ||
    Boolean(target) !== (sku === "category" || sku === "keyword")
  )
    return []
  const filter = active(now)
  const rows = await prisma.adCampaign.findMany({
    where: {
      ...filter,
      sku,
      target,
      product: {
        ...filter.product,
        ...(exclude ? { slug: { not: exclude } } : {}),
        ...(sku === "category"
          ? {
              OR: [
                { category: { slug: target } },
                { categories: { some: { category: { slug: target } } } },
              ],
            }
          : {}),
        ...(sku === "keyword"
          ? {
              keywordIndex: {
                some: { slug: target, productStatus: "published" },
              },
            }
          : {}),
      },
    },
    select: eligibility,
    orderBy: { position: "asc" },
    take: 100,
  })
  const available = rows.flatMap((row) => {
    const { product, use } = row
    if (
      !product ||
      product.id !== use.productId ||
      product.userId !== use.line.order.userId ||
      row.sku !== use.line.sku
    )
      return []
    const creative = creativeSchema.safeParse(row.creative)
    if (!creative.success) return []
    const site = URL.parse(
      /^https?:\/\//i.test(product.websiteUrl)
        ? product.websiteUrl
        : "https://" + product.websiteUrl,
    )
    if (!site || site.origin !== new URL(creative.data.destination).origin)
      return []
    return [{ ...row, creative: creative.data }]
  })
  // Each promoted impression has the same chance. Dedicated slots display
  // together for their entire run and never influence organic ordering.
  const selected =
    sku === "promoted" && available.length
      ? [available[randomInt(available.length)]]
      : available
  return selected.map((row) => ({
    ...ticket(row, now),
    endsAt: row.endsAt.getTime(),
    creative: row.creative,
  }))
}

export async function reportPlacement(input: unknown, now = new Date()) {
  const parsed = eventSchema.safeParse(input)
  if (!parsed.success) return false
  const { id, token, event } = parsed.data
  const [timestamp, nonce, sig] = token.split(".")
  const elapsed = now.getTime() - Number(timestamp)
  if (elapsed < 0 || elapsed > lifetime) return false
  const campaign = await prisma.adCampaign.findFirst({
    where: { ...active(now), id },
    select: { displayKey: true },
  })
  if (
    !campaign ||
    !timingSafeEqual(
      signature(campaign.displayKey, id, timestamp + "." + nonce),
      Buffer.from(sig, "hex"),
    )
  )
    return false
  // One anonymous random nonce per served card. No cookies, IPs or user IDs.
  const day = new Date(new Date(Number(timestamp)).toISOString().slice(0, 10))
  // Merge the two flags in a single conflict handler, even when a click
  // arrives while the view is being recorded for the same render.
  await prisma.$executeRaw`INSERT INTO "AdMetric" ("campaignId","day","visitor","clicked","viewed")
 VALUES (${id},${day},${nonce},${event === "click"},${event === "view"})
 ON CONFLICT ("campaignId","day","visitor") DO UPDATE SET
 "clicked"="AdMetric"."clicked" OR EXCLUDED."clicked",
 "viewed"="AdMetric"."viewed" OR EXCLUDED."viewed"`
  return true
}
