import type { Payment } from "dodopayments/resources/payments"
import prisma from "@/lib/prisma"
import { readMetadataString } from "./subscriptionMetadata"
import { earliestLaunchDay, launchDay } from "@/lib/products/launch"
import { getPeriodWindow } from "./leaderboard/windows"
import {
  assignLaunchDate,
  lockLaunchListing,
  readLaunchHistory,
} from "./productLaunches"
import type { Prisma } from "@/lib/vendor/prisma/client"

// Subscription renewals inherit checkout metadata. Only the enrollment
// payment can book (or revoke) the relaunch purchased with a plan.
type PaymentSummary = {
  metadata?: unknown
  charge_type?: string | null
  subscription_id?: string | null
  is_multi_subscription?: boolean
}

export function isPlanRelaunch(payment: PaymentSummary) {
  const data = payment.metadata
  if (
    !data ||
    typeof data !== "object" ||
    !("purpose" in data) ||
    data.purpose !== "plan_relaunch"
  )
    return false
  if (
    payment.subscription_id ||
    payment.is_multi_subscription ||
    payment.charge_type
  )
    return payment.charge_type === "new"
  return true
}

export function isRelaunchPayment(payment: PaymentSummary) {
  if (isPlanRelaunch(payment)) return true
  // Keep processing older checkout sessions and reversals.
  const data = payment.metadata
  return (
    !!data &&
    typeof data === "object" &&
    "purpose" in data &&
    data.purpose === "product_relaunch"
  )
}

function isReversed(payment: Payment) {
  return (
    !!payment.refund_status ||
    payment.refunds?.some((refund) => refund.status === "succeeded") ||
    payment.disputes?.some((dispute) =>
      ["dispute_accepted", "dispute_lost"].includes(dispute.dispute_status),
    )
  )
}

function matchesCart(payment: Payment, externalId: string) {
  const cart = payment.product_cart
  if (isPlanRelaunch(payment)) {
    // The order is bound to the server-created checkout session and its
    // full USD total. Dodo only lists one-time items in product_cart.
    if (
      !payment.metadata?.planId ||
      payment.metadata.relaunchProduct !== externalId
    )
      return false
    if (payment.subscription_id || payment.is_multi_subscription)
      return (
        payment.charge_type === "new" && !!payment.metadata.relaunchSubscription
      )
    if (payment.metadata.relaunchSubscription) return false
    if (payment.metadata.oneTimeCart) {
      return (
        cart?.some(
          (item) => item.product_id === externalId && item.quantity > 0,
        ) === true
      )
    }
  }
  return (
    !payment.is_multi_subscription &&
    !payment.subscription_id &&
    cart?.length === 1 &&
    cart[0].product_id === externalId &&
    cart[0].quantity === 1 &&
    !cart[0].addons?.length
  )
}

function matchesPurchase(
  payment: Payment,
  order: { externalId: string | null; price: number | null },
) {
  const total = payment.total_amount
  const tax = payment.tax ?? 0
  return (
    !!order.price &&
    !!order.externalId &&
    !payment.discount_id &&
    !payment.discounts?.length &&
    matchesCart(payment, order.externalId) &&
    payment.currency === "USD" &&
    Number.isSafeInteger(tax) &&
    tax >= 0 &&
    tax <= total &&
    (total === order.price || total - tax === order.price)
  )
}

// Remove a revoked entry immediately, including when the next rollup is
// pending. The listing and scores from other launch weeks stay intact.
async function withdrawScore(
  tx: Prisma.TransactionClient,
  productId: string,
  day: Date,
) {
  const { periodStart, periodEnd } = getPeriodWindow("week", day)
  const [row] = await tx.$queryRaw<{ runId: string; rank: number | null }[]>`
    DELETE FROM "ProductLeaderboardScore" s USING "LeaderboardRun" r
    WHERE r.id = s."runId" AND s."productId" = ${productId}
      AND r."periodStart" = ${periodStart} AND r."periodEnd" = ${periodEnd}
    RETURNING s."runId", s.rank`
  if (row?.rank)
    await tx.productLeaderboardScore.updateMany({
      where: { runId: row.runId, rank: { gt: row.rank } },
      data: { rank: { decrement: 1 } },
    })
}

type Receipt = {
  outcome: "applied" | "duplicate" | "ignored" | "invalid"
  productId?: string
  state?: "scheduled" | "launched" | "credit" | "revoked"
}

// Returns, signed webhooks and reconciliation share the same state transitions.
// Use only a provider payment snapshot, never the browser's query parameters.
export async function reconcileRelaunchPayment(
  payment: Payment,
  options: { expectedUserId?: string; revoke?: boolean; now?: Date } = {},
): Promise<Receipt> {
  const userId = readMetadataString(payment.metadata, "userId")
  const productId = readMetadataString(payment.metadata, "productId")
  const launchDate = readMetadataString(payment.metadata, "launchDate")
  const checkoutId = payment.checkout_session_id
  const paymentId = payment.payment_id
  if (
    !isRelaunchPayment(payment) ||
    !checkoutId ||
    !paymentId ||
    !productId ||
    !userId ||
    (options.expectedUserId && options.expectedUserId !== userId)
  )
    return { outcome: "invalid" }
  const reversed = options.revoke || isReversed(payment)
  if (!reversed && payment.status !== "succeeded") return { outcome: "ignored" }

  return prisma.$transaction(async (tx) => {
    const listing = await lockLaunchListing(tx, productId, userId)
    const order = await tx.productLaunch.findUnique({ where: { checkoutId } })
    if (!order || (order.paymentId && order.paymentId !== paymentId))
      return { outcome: "invalid" }
    if (!order.productId || (!listing && !reversed))
      return { outcome: "ignored" }
    if (
      order.productId !== productId ||
      (order.state === "awaiting_payment" &&
        launchDay(order.launchDate) !== launchDate)
    )
      return { outcome: "invalid" }
    if (order.state === "revoked")
      return { outcome: "duplicate", productId, state: order.state }
    if (reversed) {
      // Record a terminal reversal even when it arrived before the success event.
      await tx.productLaunch.update({
        where: { id: order.id },
        data: { state: "revoked", paymentId },
      })
      if (order.state === "launched")
        await withdrawScore(tx, productId, order.launchDate)
      return { outcome: "applied", productId, state: "revoked" }
    }
    if (!listing || !matchesPurchase(payment, order))
      return { outcome: "invalid" }
    if (order.state !== "awaiting_payment")
      return { outcome: "duplicate", productId, state: order.state }
    const history = await readLaunchHistory(tx, productId)
    const now = options.now ?? new Date()
    const today = launchDay(now)
    const day = launchDay(order.launchDate)
    await tx.productLaunch.update({
      where: { id: order.id, state: "awaiting_payment" },
      data: { state: "credit", paymentId },
    })
    // If checkout crossed midnight or another payment already booked the
    // slot, let the owner choose a new date instead of spending it silently.
    if (
      history.scheduled ||
      history.credit ||
      order.siteKey !== listing.siteKey ||
      day < earliestLaunchDay(today, history.lastLaunch)
    ) {
      return { outcome: "applied", productId, state: "credit" }
    }
    await assignLaunchDate(tx, listing, order.id, day, now)
    return {
      outcome: "applied",
      productId,
      state: day === today ? "launched" : "scheduled",
    }
  })
}
