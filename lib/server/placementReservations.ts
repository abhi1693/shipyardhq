import { randomUUID } from "node:crypto"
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
  const rows = await prisma.placementReservation.findMany({
    where: {
      slot: { in: slots },
      OR: [liveReservations(now), { grantId: null, holdUntil: { gt: now } }],
    },
    select: {
      slot: true,
      productId: true,
      planId: true,
      grantId: true,
      bookingId: true,
    },
  })
  return {
    taken: rows.filter((r) => r.productId !== productId).map((r) => r.slot),
    own: rows
      .filter((r) => r.productId === productId)
      .map(({ bookingId, ...r }) => ({
        ...r,
        partial: rows.some(
          (other) => other.bookingId === bookingId && !!other.grantId,
        ),
        baseId: bookingId.split(":")[1] ?? r.planId,
      })),
  }
}

export async function reservePositions(
  productId: string,
  planId: string,
  slots: string[],
  owners: Map<string, string> = new Map(),
) {
  if (!slots.length) return undefined
  const scopes = new Set(slots.map(positionScope))
  if (scopes.size !== slots.length) return null
  return prisma.$transaction(async (tx) => {
    // Serialize competing baskets, including multi-position package checkouts.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(172610921)`
    const now = new Date()
    const rows = await tx.placementReservation.findMany({
      where: { OR: [{ slot: { in: slots } }, { productId }] },
      include: { grant: { select: { status: true, expiresAt: true } } },
    })

    const busy = rows
      .filter(
        (r) =>
          slots.includes(r.slot) ||
          !r.grantId ||
          (r.productId === productId && scopes.has(positionScope(r.slot))),
      )
      .filter((r) =>
        r.grant
          ? r.grant.status === "active" &&
            (!r.grant.expiresAt || r.grant.expiresAt > now)
          : r.holdUntil > now,
      )
    if (busy.length) {
      if (
        busy.length === slots.length &&
        !rows.some((r) => r.bookingId === busy[0].bookingId && !!r.grantId) &&
        busy.every(
          (r) =>
            r.productId === productId &&
            r.planId === (owners.get(r.slot) ?? planId) &&
            (r.bookingId.split(":")[1] ?? r.planId) === planId &&
            !r.grantId &&
            r.bookingId === busy[0].bookingId &&
            slots.includes(r.slot),
        )
      )
        return busy[0].bookingId
      return null
    }
    await tx.placementReservation.deleteMany({
      where: { slot: { in: slots } },
    })
    const bookingId = randomUUID() + ":" + planId
    // Default Dodo hosted sessions last 24 hours. Allow for creation and webhook delivery.
    const holdUntil = new Date(now.getTime() + 25 * 3600_000)
    await tx.placementReservation.createMany({
      data: slots.map((slot) => ({
        bookingId,
        slot,
        productId,
        planId: owners.get(slot) ?? planId,
        holdUntil,
      })),
    })
    return bookingId
  })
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
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(172610921)`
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
  const position = { ...live, slot: { startsWith: prefix } }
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
