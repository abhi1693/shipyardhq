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
  metadata: { productId: string; planId: string; userId: string }
  returnUrl: string
  discountCode?: string
}

export async function createPlanCheckout({
  attemptId,
  plan,
  customer,
  productSlug,
  metadata,
  returnUrl,
  discountCode,
}: CheckoutOptions): Promise<{ url: string }> {
  const planId = plan.externalId.trim()
  if (!planId) throw new Error("Missing plan external id for checkout")

  const cancelUrl = new URL(memberProductUpgradePath(productSlug), returnUrl)
  cancelUrl.searchParams.set("planId", metadata.planId)
  const normalizedDiscount = discountCode?.trim()
  const key = createHash("sha256")
    .update(
      JSON.stringify([
        process.env.DODO_ENV,
        metadata.userId,
        metadata.productId,
        metadata.planId,
        planId,
        normalizedDiscount,
        attemptId,
      ]),
    )
    .digest("hex")

  return cacheGetOrSet({
    key: ["dodo-checkout", key],
    ttlSeconds: 300,
    loader: async () => {
      const session = await dodoClient.checkoutSessions.create(
        {
          product_cart: [{ product_id: planId, quantity: 1 }],
          minimal_address: true,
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
      return { url }
    },
  })
}
