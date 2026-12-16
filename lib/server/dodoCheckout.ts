import { createHash, randomUUID } from "node:crypto"
import { z } from "zod"
import { dodoClient } from "@/lib/dodo"
import { cacheGetOrSet } from "@/lib/server/cache"
import { memberProductUpgradePath } from "@/lib/routes"

export function checkoutAttemptId(value: unknown) {
  return z.uuidv4().safeParse(value).data ?? randomUUID()
}

type CheckoutOptions = {
  attemptId: string
  plan: { externalId: string; type?: string | null }
  customer: { email: string; name?: string | null }
  productSlug: string
  metadata: {
    productId: string
    planId: string
    userId: string
    purpose?: "plan_relaunch"
    launchDate?: string
    relaunchProduct?: string
    relaunchSubscription?: string
    bookingId?: string
    oneTimeCart?: string
    subscriptionPlans?: string
    reservedPlans?: string
  }
  returnUrl: string
  cart?: { product_id: string; quantity: number }[]
  discountCode?: string
}

export async function createPlanCheckout({
  attemptId,
  plan,
  customer,
  productSlug,
  metadata,
  returnUrl,
  cart,
  discountCode,
}: CheckoutOptions): Promise<{ url: string; sessionId?: string }> {
  const planId = plan.externalId.trim()
  if (!planId) throw new Error("Missing plan external id for checkout")

  const cancelUrl = new URL(memberProductUpgradePath(productSlug), returnUrl)
  cancelUrl.searchParams.set("planId", metadata.planId)
  if (metadata.launchDate) {
    cancelUrl.searchParams.set("relaunch", "1")
    cancelUrl.searchParams.set("launchDate", metadata.launchDate)
  }
  const normalizedDiscount = discountCode?.trim()
  const key = createHash("sha256")
    .update(
      JSON.stringify([
        process.env.DODO_ENV,
        metadata.userId,
        metadata.productId,
        metadata.planId,
        planId,
        cart,
        normalizedDiscount,
        attemptId,
        ...(metadata.launchDate ? [metadata.purpose, metadata.launchDate] : []),
      ]),
    )
    .digest("hex")

  return cacheGetOrSet({
    key: ["dodo-checkout", key],
    ttlSeconds: 300,
    loader: async () => {
      const session = await dodoClient.checkoutSessions.create(
        {
          product_cart: cart ?? [{ product_id: planId, quantity: 1 }],
          minimal_address: true,
          ...(metadata.launchDate
            ? {
                billing_currency: "USD" as const,
                feature_flags: {
                  allow_discount_code: false,
                  allow_currency_selection: false,
                },
              }
            : {}),
          customer: {
            email: customer.email,
            ...(customer.name ? { name: customer.name } : {}),
          },
          metadata,
          return_url: returnUrl,
          cancel_url: cancelUrl.href,
          ...(normalizedDiscount ? { discount_code: normalizedDiscount } : {}),
          ...(plan.type === "recurring_price"
            ? {}
            : { subscription_data: null }),
        },
        { idempotencyKey: key },
      )
      const url = session.checkout_url?.trim()
      if (!url)
        throw new Error("Missing checkout URL from Dodo session response")
      return metadata.launchDate
        ? { url, sessionId: session.session_id?.trim() }
        : { url }
    },
  })
}

// Never hold scarce inventory for a checkout whose price differs from the offer.
export async function matchesPlacementPrice(plan: {
  externalId: string
  price: number
  discount: number | null
  type: string
  paymentFrequencyCount: number | null
  paymentFrequencyInterval: string | null
}) {
  const product = await dodoClient.products.retrieve(plan.externalId)
  const rate = product.price
  if (rate.type !== "one_time_price" && rate.type !== "recurring_price")
    return false
  const discount = rate.discount_bps ?? (rate.discount ?? 0) * 100
  if (
    rate.type !== plan.type ||
    rate.currency !== "USD" ||
    rate.price !== plan.price ||
    discount !== Math.round((plan.discount ?? 0) * 100)
  )
    return false
  return rate.type === "one_time_price"
    ? !rate.pay_what_you_want
    : rate.payment_frequency_count === plan.paymentFrequencyCount &&
        rate.payment_frequency_interval.toLowerCase() ===
          plan.paymentFrequencyInterval
}
