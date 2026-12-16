import prisma from "@/lib/prisma"
import { isLaunchDay, launchDay } from "@/lib/products/launch"
import { lockLaunchListing, readLaunchHistory } from "./productLaunches"
import type { Prisma } from "@/lib/vendor/prisma/client"

async function checkRelaunch(
  tx: Prisma.TransactionClient,
  productId: string,
  userId: string,
  day: string,
) {
  const listing = await lockLaunchListing(tx, productId, userId)
  if (!listing) return { error: "listing_unavailable" } as const
  const { lastLaunch, lastPublicLaunch, scheduled, credit } =
    await readLaunchHistory(tx, productId)
  if (!lastLaunch || scheduled || credit)
    return { error: "launch_changed" } as const
  if (day < launchDay(new Date()))
    return { error: "invalid_launch_date" } as const
  if (day === lastPublicLaunch) return { error: "launch_day_taken" } as const
  return { listing } as const
}

export async function beginRelaunchCheckout(
  userId: string,
  productId: string,
  day: string,
  externalId: string,
  price: number,
  openSession: () => Promise<{ url: string; sessionId?: string }>,
) {
  if (!isLaunchDay(day)) return { error: "invalid_launch_date" } as const
  if (!externalId || !Number.isSafeInteger(price) || price <= 0)
    return { error: "invalid_plan" } as const
  const checked = await prisma.$transaction((tx) =>
    checkRelaunch(tx, productId, userId, day),
  )
  if (checked.error) return checked
  // The normal plan checkout runs outside the listing lock.
  const session = await openSession()
  const checkoutId = session.sessionId
  if (!checkoutId) throw new Error("Missing relaunch checkout session ID")

  // Recheck after the network round trip. Only a recorded session can be
  // fulfilled, and starting checkout never reserves or publishes a launch.
  return prisma.$transaction(async (tx) => {
    const current = await checkRelaunch(tx, productId, userId, day)
    if (current.error) return current
    if (current.listing.siteKey !== checked.listing.siteKey)
      return { error: "launch_changed" } as const
    const order = await tx.productLaunch.upsert({
      where: { checkoutId },
      create: {
        state: "awaiting_payment",
        productId,
        siteKey: current.listing.siteKey,
        launchDate: new Date(day),
        checkoutId,
        externalId,
        price,
      },
      update: {},
      select: {
        state: true,
        productId: true,
        launchDate: true,
        externalId: true,
        price: true,
        siteKey: true,
      },
    })
    if (
      order.state !== "awaiting_payment" ||
      order.productId !== productId ||
      order.externalId !== externalId ||
      order.siteKey !== current.listing.siteKey ||
      order.price !== price ||
      launchDay(order.launchDate) !== day
    )
      return { error: "launch_changed" } as const
    return { checkoutUrl: session.url } as const
  })
}
