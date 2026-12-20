import type { Payment } from "dodopayments/resources/payments"
import {
  Prisma,
  type CommerceOrder,
  type CommerceLine,
} from "@/lib/vendor/prisma/client"
import prisma from "@/lib/prisma"
import { isSku } from "@/lib/commerce/catalog"
import { gaItem } from "@/lib/analytics/commerce"
import type { Tx } from "./ledger"

type Receipt = Pick<
  CommerceOrder,
  "id" | "providerMode" | "gaClient" | "gaSession" | "totalCents"
> & {
  lines: Pick<
    CommerceLine,
    "sku" | "days" | "units" | "priceCents" | "quantity"
  >[]
}
type Paid = Pick<
  Payment,
  "total_amount" | "tax" | "refunds" | "status" | "payment_id"
>

// Called only after the provider receipt has passed verifyServicePayment.
export function receiptEvents(order: Receipt, payment: Paid) {
  if (
    order.providerMode !== "live_mode" ||
    !order.gaClient ||
    !order.gaSession ||
    payment.status !== "succeeded"
  )
    return []
  const tax = payment.tax ?? 0
  const net = payment.total_amount - tax
  const items = order.lines.flatMap((line) => {
    if (!isSku(line.sku)) return []
    const item = gaItem({ ...line, sku: line.sku })
    // Inclusive pricing: report merchandise net of tax.
    return [
      {
        ...item,
        price: Number(((item.price * net) / order.totalCents).toFixed(6)),
      },
    ]
  })
  function row(id: string, name: string, params: Prisma.InputJsonObject) {
    return {
      id,
      payload: {
        client_id: order.gaClient!,
        events: [
          {
            name,
            params: { transaction_id: order.id, currency: "USD", ...params },
          },
        ],
      },
    }
  }
  const rows = [
    row("purchase:" + order.id, "purchase", {
      session_id: Number(order.gaSession),
      value: net / 100,
      tax: tax / 100,
      items,
    }),
  ]
  for (const refund of payment.refunds ?? []) {
    if (
      refund.status !== "succeeded" ||
      refund.payment_id !== payment.payment_id ||
      !refund.refund_id
    )
      continue
    const full = !refund.is_partial
    if (
      !full &&
      (refund.currency !== "USD" ||
        !refund.amount ||
        refund.amount <= 0 ||
        refund.amount > payment.total_amount)
    )
      continue
    // Partial receipts contain no line allocation or tax split. Never reverse all items for one.
    rows.push(
      row(
        "refund:" + refund.refund_id,
        "refund",
        full
          ? { value: net / 100, tax: tax / 100, items }
          : { value: refund.amount! / 100 },
      ),
    )
  }
  return rows
}

export async function queueReceipt(tx: Tx, order: Receipt, payment: Paid) {
  const data = receiptEvents(order, payment)
  if (data.length)
    await tx.commerceAnalytics.createMany({ data, skipDuplicates: true })
}

export async function deliverCommerceEvents() {
  const secret = process.env.GOOGLE_ANALYTICS_API_SECRET?.trim()
  const measurement = process.env.GOOGLE_ANALYTICS_ID?.trim()
  if (
    !secret ||
    !measurement ||
    process.env.NODE_ENV !== "production" ||
    process.env.DODO_ENV?.trim() !== "live_mode"
  )
    return
  const url = new URL("https://www.google-analytics.com/mp/collect")
  url.searchParams.set("measurement_id", measurement)
  url.searchParams.set("api_secret", secret)
  const now = new Date()
  const rows = await prisma.commerceAnalytics.findMany({
    where: { nextAttempt: { lte: now }, payload: { not: Prisma.DbNull } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: 25,
  })
  for (const row of rows) {
    const claimed = await prisma.commerceAnalytics.updateMany({
      where: { id: row.id, nextAttempt: { lte: now }, attempts: row.attempts },
      data: {
        nextAttempt: new Date(
          Date.now() + Math.min(3600, 120 * 2 ** row.attempts) * 1000,
        ),
        attempts: { increment: 1 },
      },
    })
    if (!claimed.count) continue
    if (now.getTime() - row.createdAt.getTime() > 71 * 3600000) {
      console.warn("[commerce] Expired GA4 event")
    } else {
      const response = await fetch(url, {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(row.payload as Prisma.JsonObject),
          timestamp_micros: row.createdAt.getTime() * 1000,
        }),
        signal: AbortSignal.timeout(4000),
      }).catch(() => null)
      if (!response?.ok) {
        console.warn("[commerce] GA4 delivery failed", response?.status)
        continue
      }
    }
    // Keep only the event key to suppress repeated receipts.
    await prisma.commerceAnalytics.update({
      where: { id: row.id },
      data: { payload: Prisma.DbNull },
    })
  }
}
