import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import {
  isAd,
  bookingDays,
  isSku,
  type Sku,
  type Offer,
  skus,
} from "@/lib/commerce/catalog"

export type Tx = Prisma.TransactionClient
export class CommerceError extends Error {}
export const mode = () => process.env.DODO_ENV?.trim() || "unconfigured"

export const checkoutHold = 30 * 60 * 1000
// Each purchase buys time, not a particular date. Cap advance sales of shared
// inventory in days, including outstanding grants and recent checkout holds.
// Actual dates are allocated separately under the same catalog row lock.
export async function hasPlacementStock(
  tx: Tx,
  offer: { sku: string; days: number; capacity: number },
  quantity: number,
  now: Date,
) {
  if (!isAd(offer.sku) || offer.sku === "category" || offer.sku === "keyword")
    return true
  const [{ days }] = await tx.$queryRaw<{ days: number }[]>`
 SELECT coalesce(sum(l.days*(l.units*l.quantity-
   (SELECT count(*) FROM "CommerceUse" u WHERE u."lineId"=l.id AND u."returnedAt" IS NULL
     AND EXISTS(SELECT 1 FROM "AdCampaign" a WHERE a."useId"=u.id AND a."endsAt"<=${now} AND a.status='approved')))),0)::int AS days
 FROM "CommerceLine" l JOIN "CommerceOrder" o ON o.id=l."orderId"
 WHERE l.sku=${offer.sku} AND o."providerMode"=${mode()} AND
 (o.state IN ('paid','held') OR (o.state='pending' AND o."createdAt">=${new Date(now.getTime() - checkoutHold)}))`
  return days + offer.days * quantity <= bookingDays * offer.capacity
}

export async function catalog(): Promise<Offer[]> {
  const rows = await prisma.commerceOffer.findMany({
    select: {
      sku: true,
      version: true,
      priceCents: true,
      days: true,
      units: true,
      capacity: true,
      enabled: true,
    },
  })
  return skus.flatMap((sku) => {
    const row = rows.find((r) => r.sku === sku)
    return row ? [{ ...row, sku }] : []
  })
}

export async function availablePromotedOffer() {
  const offer = (await catalog()).find(
    (item) => item.sku === "promoted" && item.enabled && item.capacity > 0,
  )
  if (!offer || !(await hasPlacementStock(prisma, offer, 1, new Date())))
    return null
  return offer
}

export async function inventory(
  userId: string,
  db: Pick<Tx, "commerceLine"> = prisma,
) {
  const rows = await db.commerceLine.findMany({
    where: { order: { userId, state: "paid", providerMode: mode() } },
    orderBy: [{ order: { createdAt: "asc" } }, { orderId: "asc" }],
    select: {
      sku: true,
      days: true,
      units: true,
      quantity: true,
      _count: { select: { uses: { where: { returnedAt: null } } } },
    },
  })
  const available: Partial<Record<Sku, number>> = {}
  const nextDays: Partial<Record<Sku, number>> = {}
  for (const { sku, units, quantity, days, _count } of rows) {
    const remaining = quantity * units - _count.uses
    if (isSku(sku) && remaining > 0) {
      available[sku] = (available[sku] ?? 0) + remaining
      nextDays[sku] ??= days
    }
  }
  return { available, nextDays }
}
export async function balances(
  userId: string,
  db: Pick<Tx, "commerceLine"> = prisma,
) {
  return (await inventory(userId, db)).available
}

export async function lockProduct(tx: Tx, productId: string, userId: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
   SELECT p.id FROM "Product" p JOIN "User" u ON p."userId"=u.id
   WHERE p.id=${productId} AND u.id=${userId} AND u.status='active' AND p.status='published'
   FOR UPDATE OF p`
  if (!rows.length)
    throw new CommerceError("Choose one of your published products.")
}

// Bookings and directory redemptions lock this same row. Read the relations
// after acquiring the lock so a concurrent purchase cannot be orphaned.
export async function productRemovalBlock(tx: Tx, id: string, userId: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Product" WHERE id = ${id} AND "userId" = ${userId} FOR UPDATE`
  if (!rows.length) return "Product not found"
  const product = await tx.product.findUniqueOrThrow({
    where: { id, userId },
    select: {
      adCampaigns: {
        where: {
          status: { in: ["pending", "approved"] },
          endsAt: { gt: new Date() },
        },
        select: { id: true },
        take: 1,
      },
      submissionCampaigns: {
        where: {
          state: "running",
          targets: {
            some: {
              commerceUseId: { not: null },
              execution: { in: ["queued", "processing"] },
            },
          },
        },
        select: { id: true },
        take: 1,
      },
    },
  })
  if (product.adCampaigns.length)
    return "Cancel upcoming ads in Campaigns or wait for active ads to finish before deleting this product."
  if (product.submissionCampaigns.length)
    return "Wait for directory submissions to finish before deleting this product."
  return null
}

// Lock the orders in the same order for every redemption. Re-read uses AFTER
// locking so a waiting transaction sees the previous writer's committed slots.
export async function consume(
  tx: Tx,
  userId: string,
  productId: string,
  sku: Sku,
  references: string[],
) {
  if (!references.length || new Set(references).size !== references.length)
    throw new CommerceError("Choose a service to redeem.")
  const locked = await tx.$queryRaw<{ id: string }[]>`
 SELECT l.id FROM "CommerceOrder" o JOIN "CommerceLine" l ON o.id=l."orderId"
 WHERE o."userId"=${userId} AND o.state='paid' AND o."providerMode"=${mode()} AND l.sku=${sku}
 ORDER BY o."createdAt",o.id FOR UPDATE OF o`
  const lines = await tx.commerceLine.findMany({
    where: { id: { in: locked.map((row) => row.id) } },
    select: {
      id: true,
      quantity: true,
      units: true,
      days: true,
      uses: { where: { returnedAt: null }, select: { slot: true } },
    },
  })
  const data: {
    lineId: string
    productId: string
    slot: number
    reference: string
  }[] = []
  const durations = new Map<string, number>()
  for (const { id } of locked) {
    const line = lines.find((l) => l.id === id)
    if (!line) continue
    const occupied = new Set(line.uses.map((use) => use.slot))
    for (
      let slot = 1;
      slot <= line.units * line.quantity && data.length < references.length;
      slot++
    ) {
      if (occupied.has(slot)) continue
      data.push({
        lineId: id,
        productId,
        slot,
        reference: references[data.length],
      })
      durations.set(id, line.days)
    }
    if (data.length === references.length) break
  }
  if (data.length !== references.length)
    throw new CommerceError(
      "You don’t have enough purchases available. Check My purchases.",
    )
  const uses = await tx.commerceUse.createManyAndReturn({ data })
  return uses.map((u) => ({ ...u, days: durations.get(u.lineId)! }))
}

export async function restore(tx: Tx, id: string, reason: string) {
  const result = await tx.commerceUse.updateMany({
    where: { id, returnedAt: null },
    data: { returnedAt: new Date(), reason },
  })
  if (result.count !== 1)
    throw new CommerceError("This unit has already been returned.")
}
export const paidUse = () =>
  ({
    returnedAt: null,
    line: { order: { state: "paid", providerMode: mode() } },
  }) satisfies Prisma.CommerceUseWhereInput

export async function audit(
  tx: Tx,
  actor: string,
  subject: string,
  event: string,
  detail: Prisma.InputJsonValue = {},
) {
  await tx.commerceAudit.create({ data: { actor, subject, event, detail } })
}

// An ad that missed review must not consume a purchased run. A decision
// racing the worker can only win while the campaign is still pending.
export async function returnOverdueAds(now = new Date()) {
  const overdue = await prisma.adCampaign.findMany({
    where: { status: "pending", startsAt: { lte: now }, use: paidUse() },
    orderBy: { startsAt: "asc" },
    take: 250,
    select: { id: true, useId: true },
  })
  let returned = 0
  for (const { id, useId } of overdue) {
    returned += await prisma.$transaction(async (tx) => {
      const reason = "Review missed the start date"
      const updated = await tx.adCampaign.updateMany({
        where: { id, status: "pending", startsAt: { lte: now } },
        data: { status: "declined", feedback: reason },
      })
      if (!updated.count) return 0
      await restore(tx, useId, reason)
      await audit(tx, "system", id, "campaign.overdue")
      return 1
    })
  }
  return returned
}
