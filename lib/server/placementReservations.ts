import { createHash } from "node:crypto"
import { positionScope } from "@/lib/pricing/positions"
import prisma from "@/lib/prisma"
import type { Prisma } from "@/lib/vendor/prisma/client"
import {
  buildActivePlacementPlanFilter,
  PAID_PLACEMENT_GRANT_SOURCES,
} from "@/lib/products/placement-grants"

export function liveReservations(
  now: Date,
  planIds?: string[],
): Prisma.PlacementReservationWhereInput {
  return {
    grant: {
      status: "active",
      source: { in: [...PAID_PLACEMENT_GRANT_SOURCES] },
      startsAt: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      ...(planIds ? { planId: { in: planIds } } : {}),
    },
  }
}

export async function occupiedPositions(productId: string, slots: string[]) {
  const now = new Date()
  const own = await prisma.placementReservation.findMany({
    where: { productId, slot: { in: slots }, ...liveReservations(now) },
    select: { slot: true, productId: true, planId: true, grantId: true },
  })
  return { own, taken: own.map((r) => r.slot) }
}

// Save the checkout choices for webhook fulfillment. Only paid grants enter rotation.
export async function recordPositionChoices(
  productId: string,
  planId: string,
  slots: string[],
  owners: Map<string, string>,
  attemptId: string,
) {
  if (!slots.length) return undefined
  const scopes = new Set(slots.map(positionScope))
  if (scopes.size !== slots.length) return null
  const active = await prisma.placementReservation.findMany({
    where: { productId, ...liveReservations(new Date()) },
    select: { slot: true },
  })
  if (active.some((r) => scopes.has(positionScope(r.slot)))) return null
  const choices = slots
    .toSorted()
    .map((slot) => ({ slot, planId: owners.get(slot) ?? planId }))
  const bookingId = createHash("sha256")
    .update(JSON.stringify([attemptId, productId, planId, choices]))
    .digest("hex")
  await prisma.placementReservation.createMany({
    data: choices.map((choice) => ({ ...choice, bookingId, productId })),
    skipDuplicates: true,
  })
  return bookingId
}

export async function confirmPositions(
  tx: Prisma.TransactionClient,
  bookingId: string | undefined,
  productId: string,
  planId: string,
  grantId: string,
  expectedCount?: number,
) {
  if (!bookingId) return
  const assigned = await tx.placementReservation.updateMany({
    where: {
      bookingId,
      productId,
      planId,
      OR: [{ grantId: null }, { grantId }],
    },
    data: { grantId },
  })
  if (
    !assigned.count ||
    (expectedCount !== undefined && assigned.count !== expectedCount)
  )
    throw new Error("Sponsorship reservation missing or already claimed")
}

// Legacy paid placements rotate in the space left by exact bookings.
export function sponsorQuery(planIds: string[], prefix: string, now: Date) {
  const live = liveReservations(now, planIds)
  const position = {
    ...live,
    slot:
      prefix === "weekly:" || prefix === "partner:"
        ? { startsWith: prefix }
        : prefix,
  }
  return {
    where: {
      OR: [
        { reservations: { some: position } },
        {
          AND: [
            buildActivePlacementPlanFilter(planIds, now),
            { reservations: { none: live } },
          ],
        },
      ],
    },
    select: { reservations: { where: position, select: { slot: true } } },
  }
}
