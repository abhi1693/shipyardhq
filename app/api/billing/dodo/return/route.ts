import { auth } from "@clerk/nextjs/server"
import { randomUUID } from "crypto"
import { NextResponse } from "next/server"

import {
  orderMeasurementId,
  subscriptionMeasurementId,
} from "@/lib/server/orderMeasurement"
import { getAppBaseUrl } from "@/lib/app-url"
import { dodoClient } from "@/lib/dodo"
import prisma from "@/lib/prisma"
import {
  HOME_PATH,
  MEMBER_PRODUCTS_PATH,
  memberProductPath,
} from "@/lib/routes"
import { refreshProductPlanGrantCaches } from "@/lib/server/productPlanGrantCache"
import {
  fulfillDodoOneTimePayment,
  syncDodoSubscriptionGrant,
  type ProductPlanGrantResult,
  UNVERIFIED_SUBSCRIPTION_PLAN_CHANGE_REASON,
} from "@/lib/server/productPlanGrants"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"
import { hasVerifiedDodoSubscriptionPlanChangePayment } from "@/lib/server/dodoSubscriptionPayments"
import {
  isRelaunchPayment,
  isPlanRelaunch,
  reconcileRelaunchPayment,
} from "@/lib/server/relaunchPayment"
import { readMetadataString } from "@/lib/server/subscriptionMetadata"

type BillingRedirectCorrelation = {
  subscriptionEventId?: string
  orderEventId?: string
  token: string
  productId?: string
  planId?: string
}

function redirectUrl(
  path: string,
  billing: string,
  correlation: BillingRedirectCorrelation,
) {
  const destination = new URL(path, getAppBaseUrl())
  destination.searchParams.set("billing", billing)
  destination.searchParams.set("billingToken", correlation.token)
  if (correlation.subscriptionEventId)
    destination.searchParams.set(
      "billingSubscription",
      correlation.subscriptionEventId,
    )
  if (correlation.orderEventId)
    destination.searchParams.set("billingOrder", correlation.orderEventId)
  if (correlation.productId) {
    destination.searchParams.set("billingProductId", correlation.productId)
  }
  if (correlation.planId) {
    destination.searchParams.set("billingPlanId", correlation.planId)
  }
  return destination
}

function metadataRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

async function resolveOwnedProductDestination(
  productId: string | undefined,
  userId: string,
) {
  if (!productId) return { path: MEMBER_PRODUCTS_PATH }
  const product = await prisma.product.findFirst({
    where: { id: productId, userId },
    select: { slug: true },
  })
  return product
    ? { path: memberProductPath(product.slug), productId }
    : { path: MEMBER_PRODUCTS_PATH }
}

async function refreshChangedProjection(
  grantResult: ProductPlanGrantResult,
  reason: string,
) {
  if (grantResult.outcome === "invalid" || grantResult.outcome === "ignored")
    return
  if (!grantResult.productId) return
  await refreshProductPlanGrantCaches(grantResult.productId, reason)
}

async function hasActiveGrant(grantResult: ProductPlanGrantResult | null) {
  if (!grantResult?.grantId || !grantResult.productId) return false
  if (grantResult.outcome === "invalid" || grantResult.outcome === "ignored") {
    return false
  }
  if (grantResult.reason === UNVERIFIED_SUBSCRIPTION_PLAN_CHANGE_REASON) {
    return false
  }
  const now = new Date()
  const activeGrant = await prisma.productPlanGrant.findFirst({
    where: {
      id: grantResult.grantId,
      productId: grantResult.productId,
      status: "active",
      startsAt: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    select: { id: true },
  })
  return activeGrant !== null
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const fallbackProductId =
    requestUrl.searchParams.get("productId")?.trim() || undefined
  const fallbackPlanId =
    requestUrl.searchParams.get("planId")?.trim() || undefined
  const paymentId = requestUrl.searchParams.get("payment_id")?.trim()
  const enrollment = requestUrl.searchParams.get("enrollment") === "1"
  let subscriptionId = requestUrl.searchParams.get("subscription_id")?.trim()

  const { userId: clerkId } = await auth()
  if (!clerkId) {
    const signInPath = process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL ?? HOME_PATH
    return NextResponse.redirect(new URL(signInPath, getAppBaseUrl()))
  }
  const user = await getActiveUserByClerkId(clerkId)
  if (!user) {
    return NextResponse.redirect(new URL(HOME_PATH, getAppBaseUrl()))
  }

  const ownerId = user.id
  async function relaunchDestination(
    productId: string | undefined,
    issue?: "pending" | "failed",
  ) {
    const destination = await resolveOwnedProductDestination(productId, ownerId)
    const url = new URL(destination.path, getAppBaseUrl())
    if (issue && destination.productId) url.searchParams.set("relaunch", issue)
    return NextResponse.redirect(url)
  }
  const returningLaunch = requestUrl.searchParams.get("relaunch") === "1"
  if (returningLaunch && !paymentId)
    return relaunchDestination(fallbackProductId, "pending")

  let grantResult: ProductPlanGrantResult | null = null
  let resolvedProductId = fallbackProductId
  let expectedPlanId = fallbackPlanId
  let provisioningFailed = false
  try {
    if (
      paymentId &&
      (requestUrl.searchParams.get("planRelaunch") === "1" ||
        !(enrollment && subscriptionId))
    ) {
      const payment = await dodoClient.payments.retrieve(paymentId)
      if (isRelaunchPayment(payment)) {
        const result = await reconcileRelaunchPayment(payment, {
          expectedUserId: user.id,
        })
        if (result.productId && result.outcome === "applied") {
          await refreshProductPlanGrantCaches(
            result.productId,
            "dodo.return.relaunch",
          )
        }
        if (result.outcome === "invalid") return relaunchDestination(undefined)
        const issue =
          payment.status === "failed" ||
          payment.status === "cancelled" ||
          result.state === "revoked"
            ? "failed"
            : result.outcome === "ignored"
              ? "pending"
              : undefined
        if (issue || !isPlanRelaunch(payment))
          return relaunchDestination(
            result.productId ??
              readMetadataString(payment.metadata, "productId"),
            issue,
          )
      }
      const metadata = metadataRecord(payment.metadata)
      resolvedProductId =
        readMetadataString(metadata, "productId", "product_id") ??
        resolvedProductId
      expectedPlanId =
        readMetadataString(metadata, "planId", "plan_id") ?? expectedPlanId
      if (payment.is_multi_subscription) {
        for (const id of payment.subscription_ids) {
          const sub = await dodoClient.subscriptions.retrieve(id)
          grantResult = await syncDodoSubscriptionGrant(sub, {
            expectedUserId: user.id,
            providerObservedAt: new Date(),
          })
          await refreshChangedProjection(grantResult, "dodo.return.cart")
        }
      } else if (enrollment && payment.subscription_id) {
        if (payment.charge_type === "new" && metadata?.oneTimeCart)
          await refreshChangedProjection(
            await fulfillDodoOneTimePayment(payment, {
              expectedUserId: user.id,
            }),
            "dodo.return.cart-payment",
          )
        subscriptionId = payment.subscription_id
      } else {
        grantResult = await fulfillDodoOneTimePayment(payment, {
          expectedUserId: user.id,
        })
        await refreshChangedProjection(grantResult, "dodo.return.payment")
      }
    }
    if (subscriptionId && (enrollment || !paymentId)) {
      const subscription =
        await dodoClient.subscriptions.retrieve(subscriptionId)
      const metadata = metadataRecord(subscription.metadata)
      resolvedProductId =
        readMetadataString(metadata, "productId", "product_id") ??
        resolvedProductId
      const metadataPlanId = readMetadataString(metadata, "planId", "plan_id")
      const providerExternalPlanId = subscription.product_id?.trim() || null
      // Once Dodo reports a target product, it is authoritative. Clear the
      // baseline/query plan before resolving it so catalog drift or a lookup
      // failure can never make the previous active plan certify this return.
      if (providerExternalPlanId) expectedPlanId = undefined
      const providerPlan = providerExternalPlanId
        ? await prisma.plan.findUnique({
            where: { externalId: providerExternalPlanId },
            select: { id: true },
          })
        : null
      expectedPlanId = providerExternalPlanId
        ? providerPlan?.id
        : (metadataPlanId ?? expectedPlanId)
      const providerObservedAt = new Date()
      const planChangePaymentSucceeded =
        await hasVerifiedDodoSubscriptionPlanChangePayment({
          subscriptionId,
          productId: subscription.product_id,
          status: subscription.status,
          metadata: subscription.metadata,
        })
      grantResult = await syncDodoSubscriptionGrant(subscription, {
        expectedUserId: user.id,
        providerObservedAt,
        planChangePaymentSucceeded,
      })
      await refreshChangedProjection(grantResult, "dodo.return.subscription")
    }
  } catch (error) {
    provisioningFailed = true
    console.error("[dodo-return] entitlement fallback failed", {
      paymentId,
      subscriptionId,
      error,
    })
  }

  if (returningLaunch && provisioningFailed)
    return relaunchDestination(fallbackProductId, "pending")
  const productId = grantResult?.productId ?? resolvedProductId
  if (!expectedPlanId && grantResult?.grantId) {
    try {
      const grant = await prisma.productPlanGrant.findUnique({
        where: { id: grantResult.grantId },
        select: { planId: true },
      })
      expectedPlanId = grant?.planId
    } catch (error) {
      console.error("[dodo-return] failed to resolve expected plan", {
        grantId: grantResult.grantId,
        error,
      })
    }
  }
  const destination = await resolveOwnedProductDestination(productId, user.id)
  const billing =
    !provisioningFailed && (await hasActiveGrant(grantResult))
      ? "success"
      : "processing"
  const canPollOwnedGrant = Boolean(
    destination.productId &&
    expectedPlanId &&
    (grantResult === null
      ? provisioningFailed
      : grantResult.outcome !== "invalid" && grantResult.outcome !== "ignored"),
  )
  const url = redirectUrl(destination.path, billing, {
    token: randomUUID(),
    subscriptionEventId:
      enrollment && subscriptionId && canPollOwnedGrant
        ? subscriptionMeasurementId(subscriptionId)
        : undefined,
    orderEventId:
      paymentId && !enrollment && canPollOwnedGrant
        ? orderMeasurementId(paymentId)
        : undefined,
    productId: canPollOwnedGrant ? destination.productId : undefined,
    planId: canPollOwnedGrant ? expectedPlanId : undefined,
  })
  const next = requestUrl.searchParams.getAll("nextPosition")
  if (destination.productId && next.length) {
    url.pathname += "/upgrade"
    for (const id of next.slice(0, 24))
      if (id.length <= 100) url.searchParams.append("nextPosition", id)
  }
  return NextResponse.redirect(url)
}
