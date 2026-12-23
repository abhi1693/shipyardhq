"use client"
import { useEffect, useRef, useState } from "react"
import type { Creative } from "@/lib/commerce/creative"
import { measurePlacement, placementEndpoint } from "@/lib/commerce/impressions"
import {
  type AdSku,
  type Offer,
  titles,
  usd,
  unitLabel,
} from "@/lib/commerce/catalog"
import {
  addService,
  openCartEvent,
  useServiceCart,
} from "@/hooks/useServiceCart"
import { trackSale } from "@/lib/analytics/commerce"
import { sampleAd, ServiceArtwork, spotlightExamples } from "./ServiceArtwork"
import "./placement.css"

type Display = { id: string; endsAt: number; creative: Creative; token: string }
function SponsoredLink({
  item,
  billboard,
}: {
  item: Display
  billboard: boolean
}) {
  const ref = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    const link = ref.current
    if (link) return measurePlacement(link, item)
  }, [item])
  return (
    <a
      ref={ref}
      className="campaign-link"
      href={item.creative.destination}
      rel="sponsored nofollow noopener noreferrer"
      target="_blank"
    >
      <ServiceArtwork ad={item.creative} compact={!billboard} />
    </a>
  )
}

export type SamplePrice = { offer: Offer; available: boolean }

function SamplePlacement({ sku, price }: { sku: AdSku; price: SamplePrice }) {
  const { offer, available } = price
  const { items, ready } = useServiceCart()
  if (offer.sku !== sku) return null
  const compact = sku === "homepage" || sku === "promoted"
  const title = titles[sku]
  const rate = usd(offer.priceCents) + " / " + unitLabel(offer)
  const inCart = items.some((item) => item.sku === sku)
  const disabled = !ready || (!available && !inCart)
  const label = inCart ? "In cart" : available ? rate : "Unavailable"
  const examples =
    sku === "homepage"
      ? spotlightExamples
      : [
          {
            name: "Your product",
            headline: "Put your launch here.",
            Icon: undefined,
          },
        ]
  const actionTitle = inCart
    ? "Open cart"
    : available
      ? "Add " + title + " to cart"
      : title + " unavailable"
  function openCart() {
    if (inCart || addService(offer)) {
      window.dispatchEvent(new Event(openCartEvent))
      return
    }
    trackSale("add_to_cart", [{ ...offer, quantity: 1 }])
  }
  return examples.map(({ name, headline, Icon }) => (
    <button
      key={name}
      type="button"
      className="campaign-link"
      data-sample={sku}
      disabled={disabled}
      aria-haspopup="dialog"
      onClick={openCart}
      title={actionTitle}
    >
      <ServiceArtwork
        sample
        sampleIcon={Icon}
        compact={compact}
        compactAction={compact}
        disclosure="Sample ad"
        ad={{
          ...sampleAd,
          name,
          image: "/images/beacon-preview.webp",
          headline,
          description: "",
          cta: label,
        }}
      />
      <span className="sr-only">
        {!offer.enabled && !inCart && available ? "Preview price. " : ""}
        {inCart ? "Open cart for " + title : actionTitle}
      </span>
    </button>
  ))
}

type Props = {
  sku: AdSku
  target?: string
  exclude?: string
  samplePrice?: SamplePrice
  asListItem?: boolean
}
export function Placement({
  sku,
  target = "",
  exclude = "",
  samplePrice,
  asListItem,
}: Props) {
  const query = new URLSearchParams({ sku, target, exclude }).toString()
  return (
    <DisplayGroup
      key={query}
      query={query}
      sku={sku}
      samplePrice={samplePrice}
      asListItem={asListItem}
    />
  )
}

// Public pages can be cached for longer than a campaign. Check eligibility
// outside the page cache and refresh open tabs when the run ends.
function DisplayGroup({
  query,
  sku,
  samplePrice,
  asListItem,
}: {
  query: string
  sku: AdSku
  samplePrice?: SamplePrice
  asListItem?: boolean
}) {
  const [items, setItems] = useState<Display[] | null>()
  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined
    async function refresh() {
      let next: Display[] | null = null
      try {
        const response = await fetch(placementEndpoint + "?" + query, {
          signal: controller.signal,
          cache: "no-store",
          credentials: "omit",
        })
        if (response.ok) next = await response.json()
      } catch {
        /* Failed delivery must not affect the organic page. */
      }
      if (controller.signal.aborted) return
      setItems(next)
      if (next?.length) {
        timer = window.setTimeout(
          () => {
            setItems(null)
            void refresh()
          },
          Math.max(
            1000,
            Math.min(
              25 * 60000,
              ...next.map((item) => item.endsAt - Date.now()),
            ),
          ),
        )
      }
    }
    void refresh()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query])
  if (items === undefined && sku === "homepage" && samplePrice)
    return <SpotlightSkeleton />
  if (!items || (!items.length && !samplePrice)) return null
  const Container = asListItem ? "li" : "div"
  return (
    <Container className="campaign-placement" data-placement={sku}>
      {!items.length && samplePrice && (
        <SamplePlacement sku={sku} price={samplePrice} />
      )}
      {items.map((item) => (
        <SponsoredLink
          key={item.id}
          item={item}
          billboard={sku === "billboard"}
        />
      ))}
    </Container>
  )
}

export function SpotlightSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="campaign-placement"
      data-placement="homepage"
    >
      {spotlightExamples.map(({ name }) => (
        <span key={name}>
          <span className="promo-listing">
            <span className="promo-identity">
              <span className="promo-logo" />
              <span>&nbsp;</span>
            </span>
            <span className="promo-short">&nbsp;</span>
          </span>
        </span>
      ))}
    </div>
  )
}
