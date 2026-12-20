"use client"

import { useEffect, useState } from "react"
import type { CheckoutBreakdownData } from "dodopayments-checkout"
import { Button } from "@/components/atoms/button"
import { Skeleton } from "@/components/atoms/skeleton"
import { trackSale, type SaleLine } from "@/lib/analytics/commerce"
import { titles, unitLabel, usd } from "@/lib/commerce/catalog"

export type CheckoutSession = {
  url: string
  mode: "test" | "live"
  lines: SaleLine[]
}
export function InlineCheckout({
  session,
  back,
}: {
  session: CheckoutSession
  back: () => void
}) {
  const [quote, setQuote] = useState<CheckoutBreakdownData>()
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let disposed = false
    let close: (() => void) | undefined
    let submitted = false
    let paymentType: string | undefined
    const fail = () => {
      if (!disposed) {
        setLoading(false)
        setError("Checkout couldn’t load. Return to your cart to retry.")
      }
    }
    const timer = setTimeout(fail, 30000)
    import("dodopayments-checkout")
      .then(({ DodoPayments }) => {
        if (disposed) return
        DodoPayments.Initialize({
          displayType: "inline",
          mode: session.mode,
          onEvent: ({ event_type, data }) => {
            if (disposed) return
            if (
              event_type === "checkout.breakdown" ||
              event_type === "checkout.form_ready" ||
              event_type === "checkout.payment_page_opened" ||
              event_type === "checkout.resize"
            ) {
              clearTimeout(timer)
              setLoading(false)
            }
            if (event_type === "checkout.breakdown" && data?.message)
              setQuote(data.message as CheckoutBreakdownData)
            if (event_type === "checkout.payment_method_selected") {
              const method = (
                data?.message as { payment_method_type?: unknown } | undefined
              )?.payment_method_type
              paymentType =
                typeof method === "string" && /^[a-z_]{2,40}$/.test(method)
                  ? method
                  : undefined
            }
            if (event_type === "checkout.pay_button_clicked" && !submitted) {
              submitted = true
              trackSale(
                "add_payment_info",
                session.lines,
                paymentType ? { payment_type: paymentType } : {},
              )
            }
            if (
              event_type === "checkout.link_expired" ||
              event_type === "checkout.closed"
            )
              setError(
                "This checkout has ended. Check your purchases before retrying.",
              )
            if (event_type === "checkout.error")
              setError(
                "There was a checkout error. Check the payment form or return to your cart.",
              )
          },
        })
        close = () => DodoPayments.Checkout.close(false)
        DodoPayments.Checkout.open({
          checkoutUrl: session.url,
          elementId: "service-payment",
        })
      })
      .catch(fail)
    return () => {
      disposed = true
      clearTimeout(timer)
      close?.()
    }
  }, [session])
  const subtotal = session.lines.reduce(
    (n, l) => n + l.priceCents * l.quantity,
    0,
  )
  const amount = quote?.finalTotal ?? quote?.total
  const currency = quote?.finalTotalCurrency ?? quote?.currency ?? "USD"
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 sm:px-6">
      <div className="flex items-center justify-between py-3">
        <h3>Secure checkout</h3>
        <Button variant="link" onClick={back}>
          Edit cart
        </Button>
      </div>
      {session.lines.map((l) => (
        <div key={l.sku} className="mb-2 flex justify-between gap-2 text-sm">
          <span>
            {l.quantity} × {titles[l.sku]} <small>({unitLabel(l)})</small>
          </span>
          <strong>{usd(l.priceCents * l.quantity)}</strong>
        </div>
      ))}
      <div className="space-y-1 border-y py-3 text-sm">
        <p className="flex justify-between">
          Subtotal<span>{usd(quote?.subTotal ?? subtotal)}</span>
        </p>
        <p className="flex justify-between">
          Tax
          <span>
            {quote?.tax == null ? "Calculated below" : usd(quote.tax)}
          </span>
        </p>
        <strong className="flex justify-between">
          One-time total
          <span>
            {amount == null
              ? "Pending"
              : new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency,
                  currencyDisplay: "code",
                }).format(amount / 100)}
          </span>
        </strong>
      </div>
      <a
        href="/legal/terms#payments"
        target="_blank"
        rel="noopener noreferrer"
        className="my-3 inline-block text-xs underline"
      >
        Payment and refund terms
      </a>
      {error && <p role="alert">{error}</p>}
      {loading && !error && <Skeleton className="h-24" />}
      <div id="service-payment" className="w-full" />
    </div>
  )
}
