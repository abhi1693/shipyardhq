import { createHash } from "node:crypto"
import { getAppBaseUrl } from "@/lib/app-url"
import { dodoClient } from "@/lib/dodo"
import prisma from "@/lib/prisma"
import {
  earliestLaunchDay,
  isLaunchDay,
  launchDay,
} from "@/lib/products/launch"
import { memberProductPath } from "@/lib/routes"
import { cacheGetOrSet, cacheMiss } from "@/lib/server/cache"
import { lockLaunchListing, readLaunchHistory } from "./productLaunches"
import type { ActiveUser } from "./userStatus"
import type { Prisma } from "@/lib/vendor/prisma/client"

const CHECKOUT_TTL_SECONDS = 300

// This is a separate one-time purchase, independent of visibility plans.
// Re-read the provider amount on confirmation so a stale quote cannot be charged.
export async function getRelaunchPrice() {
  const externalId = process.env.DODO_RELAUNCH_PRODUCT_ID?.trim()
  if (!externalId) return null
  const product = await dodoClient.products.retrieve(externalId)
  const rate = product.price
  if (
    product.product_id !== externalId ||
    product.is_recurring ||
    rate.type !== "one_time_price" ||
    rate.currency !== "USD" ||
    rate.pay_what_you_want ||
    rate.discount ||
    rate.discount_bps ||
    !Number.isSafeInteger(rate.price) ||
    rate.price <= 0
  )
    return null
  return rate.price
}

function quoteKey(externalId: string) {
  return ["relaunch-quote", process.env.DODO_ENV ?? "", externalId]
}

export async function getRelaunchQuote() {
  const externalId = process.env.DODO_RELAUNCH_PRODUCT_ID?.trim()
  if (!externalId) return null
  return cacheGetOrSet({
    key: quoteKey(externalId),
    ttlSeconds: CHECKOUT_TTL_SECONDS,
    loader: getRelaunchPrice,
  }).catch(() => null)
}

async function checkRelaunch(
  tx: Prisma.TransactionClient,
  productId: string,
  userId: string,
  day: string,
) {
  const listing = await lockLaunchListing(tx, productId, userId)
  if (!listing) return { error: "listing_unavailable" } as const
  const { lastLaunch, scheduled, credit } = await readLaunchHistory(
    tx,
    productId,
  )
  if (!lastLaunch || scheduled || credit)
    return { error: "launch_changed" } as const
  if (day < earliestLaunchDay(launchDay(new Date()), lastLaunch))
    return { error: "invalid_launch_date" } as const
  return { listing } as const
}

export async function beginRelaunchCheckout(
  user: Pick<NonNullable<ActiveUser>, "id" | "email">,
  productId: string,
  day: string,
  price: number,
) {
  const externalId = process.env.DODO_RELAUNCH_PRODUCT_ID?.trim()
  if (!externalId || !Number.isSafeInteger(price) || price <= 0)
    return { error: "relaunch_unavailable" } as const
  if (!isLaunchDay(day)) return { error: "invalid_launch_date" } as const
  const checked = await prisma.$transaction((tx) =>
    checkRelaunch(tx, productId, user.id, day),
  )
  if (checked.error) return checked
  const currentPrice = await getRelaunchPrice()
  if (currentPrice !== price) {
    await cacheMiss({
      key: quoteKey(externalId),
      value: currentPrice,
      ttlSeconds: CHECKOUT_TTL_SECONDS,
    })
    return { error: "relaunch_price_changed" } as const
  }

  const metadata = {
    purpose: "product_relaunch",
    productId,
    userId: user.id,
    launchDate: day,
  }
  const returnUrl = new URL("/api/billing/dodo/return", getAppBaseUrl())
  returnUrl.searchParams.set("relaunch", "1")
  returnUrl.searchParams.set("productId", productId)
  const cancelUrl = new URL(memberProductPath(checked.listing.slug), returnUrl)
  const key = createHash("sha256")
    .update(
      JSON.stringify([
        process.env.DODO_ENV,
        metadata,
        externalId,
        price,
        Math.floor(Date.now() / (CHECKOUT_TTL_SECONDS * 1000)),
      ]),
    )
    .digest("hex")
  // Never keep the database lock open during a provider request.
  const session = await cacheGetOrSet({
    key: ["dodo-relaunch", key],
    ttlSeconds: CHECKOUT_TTL_SECONDS,
    loader: async () => {
      const { checkout_url, session_id } =
        await dodoClient.checkoutSessions.create(
          {
            product_cart: [{ product_id: externalId, quantity: 1 }],
            customer: { email: user.email },
            minimal_address: true,
            subscription_data: null,
            billing_currency: "USD",
            feature_flags: {
              allow_discount_code: false,
              allow_currency_selection: false,
            },
            metadata,
            return_url: returnUrl.href,
            cancel_url: cancelUrl.href,
          },
          { idempotencyKey: key },
        )
      if (!session_id?.trim() || !checkout_url?.trim())
        throw new Error("Missing relaunch checkout details")
      return { id: session_id, url: checkout_url }
    },
  })

  // Recheck after the network round trip. Only a recorded session can be
  // fulfilled, and starting checkout never reserves or publishes a launch.
  return prisma.$transaction(async (tx) => {
    const current = await checkRelaunch(tx, productId, user.id, day)
    if (current.error) return current
    if (current.listing.siteKey !== checked.listing.siteKey)
      return { error: "launch_changed" } as const
    const order = await tx.productLaunch.upsert({
      where: { checkoutId: session.id },
      create: {
        state: "awaiting_payment",
        productId,
        siteKey: current.listing.siteKey,
        launchDate: new Date(day),
        checkoutId: session.id,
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
