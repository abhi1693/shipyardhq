import { dodoClient } from "@/lib/dodo"
import {
  isServicePayment,
  reconcileServicePayment,
} from "@/lib/server/commerce/payments"

export async function POST(request: Request) {
  const secret = process.env.DODO_WEBHOOK_SECRET?.trim()
  if (!secret)
    return Response.json({ error: "Webhook unavailable" }, { status: 503 })
  let event: Awaited<ReturnType<typeof dodoClient.webhooks.unwrap>>
  try {
    event = await dodoClient.webhooks.unwrap(await request.text(), {
      headers: Object.fromEntries(request.headers),
      key: secret,
    })
  } catch {
    return Response.json({ error: "invalid webhook" }, { status: 400 })
  }
  try {
    switch (event.type) {
      case "payment.succeeded":
      case "refund.succeeded":
      case "dispute.accepted":
      case "dispute.lost": {
        if (event.type === "payment.succeeded" && !isServicePayment(event.data))
          break
        const id = event.data.payment_id?.trim()
        if (!id) throw Error("Missing payment ID")
        // Always use the current receipt, including for late or duplicate deliveries.
        const payment = await dodoClient.payments.retrieve(id)
        if (payment.payment_id !== id) throw Error("Payment ID mismatch")
        if (isServicePayment(payment)) {
          const reversal =
            event.type === "payment.succeeded"
              ? undefined
              : event.type === "refund.succeeded"
                ? "refund"
                : "dispute"
          await reconcileServicePayment(payment, reversal)
        }
        break
      }
    }
    return Response.json({ received: true })
  } catch (error) {
    console.error(
      "[dodo-webhook] Unable to verify order",
      event.type,
      error instanceof Error ? error.name : "Unknown error",
    )
    return Response.json(
      { error: "Unable to confirm receipt" },
      { status: 500 },
    )
  }
}
