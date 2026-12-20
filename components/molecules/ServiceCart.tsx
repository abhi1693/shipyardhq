"use client"

import { InlineCheckout, type CheckoutSession } from "./InlineCheckout"
import { trackSale, attribution, type SaleLine } from "@/lib/analytics/commerce"
import { useRef, useEffect, useState } from "react"
import { ArrowRight, Trash2, ShoppingCart, LockKeyhole } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/atoms/button"
import { Skeleton } from "@/components/atoms/skeleton"
import { saveCart, useServiceCart } from "@/hooks/useServiceCart"
import { titles, unitLabel, usd, type Offer } from "@/lib/commerce/catalog"
import { ServiceQuantity } from "./ServiceQuantity"

type Quote = {
  offers: Offer[]
  attempt: string
  destination?: string
  email?: string
}
const attemptKey = "shipyard.serviceOrder"

export function PaidCart({ attempt }: { attempt: string }) {
  const { ready, items } = useServiceCart()
  useEffect(() => {
    if (!ready) return
    try {
      const previous = JSON.parse(sessionStorage.getItem(attemptKey) ?? "null")
      if (previous?.attempt !== attempt) return
      if (previous.cart === JSON.stringify(items)) saveCart([])
      sessionStorage.removeItem(attemptKey)
    } catch {
      /* Checkout confirmation does not require browser storage. */
    }
  }, [ready, items, attempt])
  return null
}

async function requestQuote(signal?: AbortSignal): Promise<Quote> {
  const response = await fetch("/api/advertising/cart", {
    cache: "no-store",
    signal,
  })
  if (!response.ok) throw Error()
  return response.json()
}

export function ServiceCart({ close }: { close: () => void }) {
  const { items, change, ready } = useServiceCart()
  const [pending, setPending] = useState(false)
  const [quote, setQuote] = useState<Quote>()
  const [message, setMessage] = useState("")
  const [revision, reload] = useState(0)
  const empty = !items.length
  useEffect(() => {
    if (!ready || empty) return
    const controller = new AbortController()
    requestQuote(controller.signal)
      .then(setQuote)
      .catch(() => {
        if (!controller.signal.aborted)
          setMessage("We couldn’t load current prices.")
      })
    return () => controller.abort()
  }, [ready, empty, revision])
  const [session, setSession] = useState<CheckoutSession>()
  const viewed = useRef(false)
  const lines: SaleLine[] = items.flatMap((item) => {
    const offer = quote?.offers.find((o) => o.sku === item.sku)
    return offer ? [{ ...offer, quantity: item.quantity }] : []
  })
  useEffect(() => {
    if (!viewed.current && lines.length) {
      viewed.current = true
      trackSale("view_cart", lines)
    }
  }, [lines])
  if (session)
    return (
      <InlineCheckout session={session} back={() => setSession(undefined)} />
    )
  if (ready && empty)
    return (
      <section className="cart-empty">
        <ShoppingCart size={34} aria-hidden />
        <h3>Your cart is empty</h3>
        <p>Add a placement, article or directory submission to get started.</p>
        <Button asChild className="cart-action">
          <Link onClick={close} href="/advertise">
            Explore services <ArrowRight aria-hidden />
          </Link>
        </Button>
      </section>
    )
  if (!quote)
    return message ? (
      <div className="cart-empty">
        <p role="alert">{message}</p>
        <Button
          variant="outline"
          onClick={() => {
            setMessage("")
            reload((n) => n + 1)
          }}
        >
          Retry
        </Button>
      </div>
    ) : (
      <Skeleton className="m-6 h-60" />
    )
  const rows = items.map((item) => ({
    item,
    offer: quote.offers.find((o) => o.sku === item.sku),
  }))
  const total = rows.reduce(
    (n, { item, offer }) => n + item.quantity * (offer?.priceCents ?? 0),
    0,
  )
  const unavailable = rows.some(({ offer }) => !offer?.enabled)
  const changed = rows.some(
    ({ offer, item }) => offer && offer.version !== item.version,
  )
  const disabled = changed || unavailable || pending

  async function pay() {
    if (!quote || disabled) return
    if (quote.destination) {
      window.location.assign(quote.destination)
      return
    }
    setMessage("")
    setPending(true)
    trackSale("begin_checkout", lines)
    const cart = JSON.stringify(items)
    let attempt = quote.attempt
    try {
      let prior
      try {
        prior = JSON.parse(sessionStorage.getItem(attemptKey) ?? "null")
      } catch {
        /* Optional storage */
      }
      if (prior?.cart === cart && prior.created > Date.now() - 25 * 60 * 1000)
        attempt = prior.attempt
      else if (prior?.attempt) attempt = (await requestQuote()).attempt
      try {
        sessionStorage.setItem(
          attemptKey,
          JSON.stringify({ cart, attempt, created: Date.now() }),
        )
      } catch {
        /* The server also deduplicates the attempt. */
      }
      const response = await fetch("/api/advertising/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shipyard-Cart": "checkout",
        },
        body: JSON.stringify({
          items,
          attempt,
          analytics: await attribution(),
        }),
      })
      const result = await response.json()
      if (response.status === 401 && result.destination) {
        window.location.assign(result.destination)
        return
      }
      if (response.ok && result.url) {
        setSession({ url: result.url, mode: result.mode, lines })
        setPending(false)
        return
      }
      setMessage(result.error || "Checkout is unavailable.")
      if (response.status === 409) reload((n) => n + 1)
    } catch {
      setMessage(
        "We couldn’t reach checkout. Check your orders before retrying.",
      )
    }
    setPending(false)
  }
  return (
    <>
      <div className="cart-items">
        {rows.map(({ item, offer }) => (
          <div className="cart-line" key={item.sku}>
            <div>
              <h3>{titles[item.sku]}</h3>
              <p>
                {offer
                  ? usd(offer.priceCents) + " / " + unitLabel(offer)
                  : "Unavailable"}
                {!offer?.enabled && quote.offers.some((o) => o.enabled)
                  ? " · Preview only"
                  : ""}
              </p>
            </div>
            <strong>
              {offer ? usd(item.quantity * offer.priceCents) : "—"}
            </strong>
            <ServiceQuantity
              sku={item.sku}
              value={item.quantity}
              disabled={pending}
              change={(q) => {
                setMessage("")
                if (offer && q !== item.quantity)
                  trackSale(
                    q > item.quantity ? "add_to_cart" : "remove_from_cart",
                    [{ ...offer, quantity: Math.abs(q - item.quantity) }],
                  )
                change(item.sku, q, item.version)
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={"Remove " + titles[item.sku]}
              disabled={pending}
              onClick={() => {
                setMessage("")
                if (offer)
                  trackSale("remove_from_cart", [
                    { ...offer, quantity: item.quantity },
                  ])
                change(item.sku, 0, item.version)
              }}
            >
              <Trash2 aria-hidden />
            </Button>
            {offer && offer.version !== item.version && (
              <div className="cart-change">
                This offer changed.{" "}
                <Button
                  variant="link"
                  size="auto"
                  onClick={() => change(item.sku, item.quantity, offer.version)}
                >
                  Accept current terms
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="cart-summary">
        <div aria-live="polite">
          <span>Subtotal</span>
          <strong>{usd(total)}</strong>
        </div>
        <p>One-time payment in USD. Taxes calculated at checkout.</p>
        {unavailable ? (
          <p role="status" className="cart-notice">
            Checkout isn’t open for preview services yet. We’ve saved your cart
            in this browser.
          </p>
        ) : changed ? (
          <p role="status" className="cart-notice">
            Review the updated offers to continue.
          </p>
        ) : quote.email ? (
          <p>Purchasing as {quote.email}</p>
        ) : null}
        {message && <p role="alert">{message}</p>}
        <Button
          className="cart-action"
          pending={pending}
          disabled={disabled}
          onClick={pay}
        >
          <LockKeyhole aria-hidden />
          {unavailable
            ? "Checkout"
            : quote.destination?.startsWith("/login")
              ? "Sign in to check out"
              : quote.destination
                ? "Complete your profile"
                : "Checkout"}
        </Button>
        <Button className="cart-continue" variant="ghost" onClick={close}>
          Continue browsing
        </Button>
      </div>
    </>
  )
}
