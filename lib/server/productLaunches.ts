import prisma from "@/lib/prisma"
import type { Prisma } from "@/lib/vendor/prisma/client"
import {
  isLaunchDay,
  launchDay,
  type LaunchSummary,
} from "@/lib/products/launch"

type Listing = {
  id: string
  slug: string
  status: "published" | "draft"
  siteKey: string
}

type Launch = {
  id: string
  launchDate: Date
  paid: boolean
}

// Lock the listing before reading any launch rows. A second submit, a webhook
// and the scheduler must all see the outcome of the previous writer.
export async function lockLaunchListing(
  tx: Prisma.TransactionClient,
  productId: string,
  userId: string,
) {
  const [listing] = await tx.$queryRaw<Listing[]>`
    SELECT p.id, p.slug, p.status::text, product_launch_site_key(p."websiteUrl") AS "siteKey"
    FROM "Product" p JOIN "User" u ON u.id = p."userId"
    WHERE p.id = ${productId} AND u.id = ${userId} AND u.status = 'active'
      AND p.status IN ('published', 'draft')
    FOR UPDATE OF p`
  return listing
}

export async function readLaunchHistory(
  tx: Prisma.TransactionClient,
  productId: string,
) {
  const [history] = await tx.$queryRaw<
    {
      last: Date | null
      lastPublic: Date | null
      scheduledId: string | null
      scheduledDate: Date | null
      paid: boolean
      creditId: string | null
    }[]
  >`
    -- A refunded appearance still used the free launch, but is no longer ranked.
    SELECT greatest(
      (SELECT max(l."launchDate") FROM "ProductLaunch" l
        WHERE l."productId" = p.id AND l.state IN ('launched','revoked') AND l."launchedAt" IS NOT NULL),
      (SELECT max(l."launchDate") FROM "ProductLaunch" l
        WHERE l."siteKey" = product_launch_site_key(p."websiteUrl") AND l.state IN ('launched','revoked') AND l."launchedAt" IS NOT NULL)
    ) AS last,
    (SELECT max(l."launchDate") FROM "ProductLaunch" l
      WHERE l."productId" = p.id AND l.state = 'launched') AS "lastPublic",
    s.id AS "scheduledId", s."launchDate" AS "scheduledDate",
    s."paymentId" IS NOT NULL AS paid,
    (SELECT id FROM "ProductLaunch" l WHERE l."productId" = p.id AND l.state = 'credit'
      ORDER BY l."createdAt", l.id LIMIT 1) AS "creditId"
    FROM "Product" p LEFT JOIN "ProductLaunch" s ON s."productId" = p.id AND s.state = 'scheduled'
    WHERE p.id = ${productId}`
  const scheduled: Launch | null =
    history?.scheduledId && history.scheduledDate
      ? {
          id: history.scheduledId,
          launchDate: history.scheduledDate,
          paid: history.paid,
        }
      : null
  return {
    lastPublicLaunch: history?.lastPublic
      ? launchDay(history.lastPublic)
      : null,
    lastLaunch: history?.last ? launchDay(history.last) : null,
    scheduled,
    credit: history?.creditId ? { id: history.creditId } : null,
  }
}

export async function getLaunchSummary(
  productId: string,
): Promise<LaunchSummary> {
  const { lastLaunch, lastPublicLaunch, scheduled, credit } =
    await readLaunchHistory(prisma, productId)
  return {
    today: launchDay(new Date()),
    lastLaunch,
    lastPublicLaunch,
    scheduled: scheduled ? launchDay(scheduled.launchDate) : null,
    paid: scheduled?.paid ?? false,
    hasCredit: Boolean(credit),
  }
}

export async function scheduleFirstLaunch(
  tx: Prisma.TransactionClient,
  productId: string,
  userId: string,
  day: string,
  now: Date,
): Promise<{ error: string } | { published: string } | { scheduled: string }> {
  const listing = await lockLaunchListing(tx, productId, userId)
  if (!listing || listing.status !== "draft")
    return { error: "publish_failed" } as const
  const { scheduled, lastLaunch } = await readLaunchHistory(tx, productId)
  if (scheduled) return { error: "already_scheduled" } as const
  if (lastLaunch) return { error: "relaunch_required" } as const
  if (!isLaunchDay(day) || day < launchDay(now))
    return { error: "invalid_launch_date" } as const
  if (day > launchDay(now)) {
    await tx.productLaunch.create({
      data: {
        productId,
        siteKey: listing.siteKey,
        launchDate: new Date(day),
        state: "scheduled",
      },
    })
    return { scheduled: listing.slug } as const
  }
  // The publication trigger records the first launch in this same transaction.
  await tx.product.update({
    where: { id: productId },
    data: { status: "published", publishedAt: now },
    select: { id: true },
  })
  return { published: listing.slug } as const
}

export async function assignLaunchDate(
  tx: Prisma.TransactionClient,
  listing: Listing,
  launchId: string,
  day: string,
  now: Date,
) {
  const immediate = day === launchDay(now)
  await tx.productLaunch.update({
    where: {
      id: launchId,
      productId: listing.id,
      state: { in: ["scheduled", "credit"] },
    },
    data: {
      state: immediate ? "launched" : "scheduled",
      launchDate: new Date(day),
      launchedAt: immediate ? now : null,
    },
    select: { id: true },
  })
  if (immediate && listing.status === "draft") {
    await tx.product.update({
      where: { id: listing.id },
      data: { status: "published", publishedAt: now },
      select: { id: true },
    })
  }
}

// A paid date can be removed without throwing away the purchase. A credit
// belongs to this product only and is consumed by scheduling it again.
export async function changeLaunchDate(args: {
  productId: string
  userId: string
  previous: string | null
  day: string | null
}) {
  return prisma.$transaction(async (tx) => {
    const listing = await lockLaunchListing(tx, args.productId, args.userId)
    if (!listing) return { error: "listing_unavailable" } as const
    const { scheduled, credit, lastPublicLaunch } = await readLaunchHistory(
      tx,
      listing.id,
    )
    const now = new Date()
    const today = launchDay(now)
    const original = scheduled ? launchDay(scheduled.launchDate) : null
    if (original !== args.previous || (original && original <= today)) {
      return { error: "launch_changed" } as const
    }
    if (args.day === null && scheduled) {
      if (scheduled.paid) {
        await tx.productLaunch.update({
          where: { id: scheduled.id },
          data: { state: "credit" },
        })
      } else {
        await tx.productLaunch.delete({ where: { id: scheduled.id } })
      }
      return { slug: listing.slug, launched: false } as const
    }
    const slot = scheduled ?? credit
    if (!slot) return { error: "relaunch_required" } as const
    if (!isLaunchDay(args.day) || args.day < today)
      return { error: "invalid_launch_date" } as const
    if (args.day === lastPublicLaunch)
      return { error: "launch_day_taken" } as const
    await assignLaunchDate(tx, listing, slot.id, args.day, now)
    return { slug: listing.slug, launched: args.day === today } as const
  })
}

// Scheduled listings remain drafts. SKIP LOCKED lets another worker or a
// member editing a date finish first. Missed paid dates become credits.
export async function publishDueLaunches(now = new Date()) {
  const today = new Date(launchDay(now))
  return prisma.$transaction(async (tx) => {
    const due = await tx.$queryRaw<{ id: string }[]>`
      SELECT p.id FROM "ProductLaunch" l
      JOIN "Product" p ON p.id = l."productId"
      JOIN "User" u ON u.id = p."userId"
      WHERE l.state = 'scheduled' AND l."launchDate" <= ${launchDay(now)}::date
        AND p.status IN ('draft', 'published') AND u.status = 'active'
      ORDER BY l."launchDate", p.id
      LIMIT 250 FOR UPDATE OF p SKIP LOCKED`
    if (!due.length) return []
    const productIds = due.map(({ id }) => id)
    await tx.productLaunch.updateMany({
      where: {
        productId: { in: productIds },
        state: "scheduled",
        paymentId: { not: null },
        launchDate: { lt: today },
      },
      data: { state: "credit" },
    })
    const launches = await tx.productLaunch.updateManyAndReturn({
      where: {
        productId: { in: productIds },
        state: "scheduled",
        launchDate: { lte: today },
      },
      data: { state: "launched", launchedAt: now, launchDate: today },
      select: { productId: true },
    })
    const ids = launches.flatMap(({ productId }) =>
      productId ? [productId] : [],
    )
    await tx.product.updateMany({
      where: { id: { in: ids }, status: "draft" },
      data: { status: "published", publishedAt: now },
    })
    return ids
  })
}
