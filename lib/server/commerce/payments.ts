import { queueReceipt } from "./analytics"
import "server-only"
import type { Payment } from "dodopayments/resources/payments"
import type {
  CommerceOrder,
  CommerceLine,
  CommerceOrderState,
} from "@/lib/vendor/prisma/client"
import prisma from "@/lib/prisma"
import { dodoClient } from "@/lib/dodo"
import { audit, mode } from "./ledger"
import { checkoutPurpose } from "./checkout"

type Order = CommerceOrder & { lines: CommerceLine[] }
export const isServicePayment = (p: Pick<Payment, "metadata">) =>
  p.metadata?.purpose === checkoutPurpose
type Reversal = "refund" | "dispute"

export function verifyServicePayment(
  payment: Payment,
  order: Order,
  reversal?: Reversal,
): CommerceOrderState {
  const items = payment.product_cart
  const tax = payment.tax ?? 0
  if (
    !payment.payment_id ||
    !isServicePayment(payment) ||
    payment.metadata?.orderId !== order.id ||
    payment.metadata?.userId !== order.userId ||
    !order.sessionId ||
    order.sessionId !== payment.checkout_session_id ||
    (order.paymentId && order.paymentId !== payment.payment_id) ||
    payment.subscription_id ||
    payment.is_multi_subscription ||
    payment.subscription_ids?.length ||
    payment.charge_type ||
    payment.is_update_payment_method ||
    payment.includes_usage ||
    !Number.isSafeInteger(payment.total_amount) ||
    payment.discounts?.length ||
    payment.discount_id ||
    payment.currency !== "USD" ||
    !Number.isSafeInteger(tax) ||
    tax < 0 ||
    tax > payment.total_amount ||
    (payment.total_amount !== order.totalCents &&
      payment.total_amount - tax !== order.totalCents) ||
    !items?.length ||
    items.length !== order.lines.length ||
    !order.lines.every((l) =>
      items.some(
        (i) =>
          i.product_id === l.externalId &&
          i.quantity === l.quantity &&
          !i.addons?.length,
      ),
    )
  )
    throw Error("Dodo receipt does not match this service order")
  if (
    order.state === "reversed" ||
    reversal === "dispute" ||
    payment.refund_status === "full" ||
    payment.disputes?.some((d) =>
      ["dispute_accepted", "dispute_lost"].includes(d.dispute_status),
    )
  )
    return "reversed"
  if (
    order.state === "held" ||
    reversal === "refund" ||
    payment.refund_status ||
    payment.refunds?.some((r) => r.status === "succeeded")
  )
    return "held"
  if (payment.status !== "succeeded")
    throw Error("Service payment has not succeeded")
  return "paid"
}

export async function reconcileServicePayment(
  payment: Payment,
  reversal?: Reversal,
) {
  const id = payment.metadata?.orderId
  if (!isServicePayment(payment) || typeof id !== "string" || !id)
    throw Error("Missing service order")
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "CommerceOrder" WHERE id=${id} FOR UPDATE`
    const order = await tx.commerceOrder.findUniqueOrThrow({
      where: { id, providerMode: mode() },
      include: { lines: true },
    })
    const state = verifyServicePayment(payment, order, reversal)
    await queueReceipt(tx, order, payment)
    if (order.state === state) return state
    const now = new Date()
    await tx.commerceOrder.update({
      where: { id },
      data: {
        state,
        paymentId: payment.payment_id,
        paidAt: order.paidAt ?? now,
      },
    })
    if (state === "reversed") {
      const where = { line: { orderId: id }, returnedAt: null }
      await tx.adCampaign.updateMany({
        where: { use: where, status: { in: ["approved", "pending"] } },
        data: { status: "cancelled", feedback: "Payment reversed" },
      })
      const unfinished = await tx.submissionTarget.findMany({
        where: {
          commerceUse: where,
          execution: { in: ["queued", "processing"] },
        },
        select: { id: true, campaignId: true, revision: true },
      })
      if (unfinished.length) {
        const ids = unfinished.map((t) => t.id)
        await tx.submissionAttempt.updateMany({
          where: { targetId: { in: ids }, finishedAt: null },
          data: { finishedAt: now, resultCode: "payment_reversed" },
        })
        await tx.submissionTarget.updateMany({
          where: {
            id: { in: ids },
            execution: { in: ["queued", "processing"] },
          },
          data: { execution: "cancelled", revision: { increment: 1 } },
        })
        await tx.submissionEvent.createMany({
          data: unfinished.map((t) => ({
            targetId: t.id,
            sequence: t.revision + 1,
            actor: "system",
            kind: "payment_reversed",
          })),
        })
        await tx.submissionCampaign.updateMany({
          where: {
            id: { in: unfinished.map((t) => t.campaignId) },
            state: "running",
            targets: { none: { execution: { in: ["queued", "processing"] } } },
          },
          data: { state: "cancelled", closedAt: now, mailboxId: null },
        })
      }
      await tx.commerceUse.updateMany({
        where,
        data: { returnedAt: now, reason: "Payment reversed" },
      })
    }
    await audit(tx, "dodo", id, "order." + state, {
      paymentId: payment.payment_id,
    })
    return state
  })
}

// Re-read the checkout created by Shipyard. Redirect parameters alone can
// neither select a payment nor release purchased units.
export async function confirmCheckout(userId: string, id: string) {
  const order = await prisma.commerceOrder.findFirst({
    where: { id, userId, providerMode: mode() },
  })
  if (!order?.sessionId) return null
  if (order.state !== "pending") return order.state
  const session = await dodoClient.checkoutSessions.retrieve(order.sessionId)
  if (
    session.id !== order.sessionId ||
    !session.payment_id ||
    session.payment_status !== "succeeded"
  )
    return "pending"
  const current = await dodoClient.payments.retrieve(session.payment_id)
  if (
    current.payment_id !== session.payment_id ||
    current.metadata?.orderId !== id
  )
    throw Error("Different service checkout")
  return reconcileServicePayment(current)
}
