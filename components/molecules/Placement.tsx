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
import {
  GuidePromotionArtwork,
  GuidePromotionFallback,
  guideExample,
} from "./GuidePromotionArtwork"
import "./placement.css"

type Display = { id: string; endsAt: number; creative: Creative; token: string }
function SponsoredLink({
  item,
  billboard,
  guideCard,
}: {
  item: Display
  billboard: boolean
  guideCard: boolean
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
      {guideCard ? (
        <GuidePromotionArtwork ad={item.creative} />
      ) : (
        <ServiceArtwork ad={item.creative} compact={!billboard} />
      )}
    </a>
  )
}

export type SamplePrice = { offer: Offer; available: boolean }

function SamplePlacement({
  sku,
  price,
  guideCard,
}: {
  sku: AdSku
  price: SamplePrice
  guideCard: boolean
}) {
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
      {guideCard ? (
        <GuidePromotionArtwork
          sample
          rate={rate}
          ad={{ ...guideExample, cta: inCart ? "Open cart" : "Add to cart" }}
        />
      ) : (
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
      )}
      <span className="sr-only">
        {!offer.enabled && !inCart && available ? "Preview price. " : ""}
        {inCart ? "Open cart for " + title : actionTitle}
      </span>
    </button>
  ))
}

type Props = {
  sku: AdSku
  requestSample?: boolean
  target?: string
  exclude?: string
  samplePrice?: SamplePrice
  guideCard?: boolean
  asListItem?: boolean
}
export function Placement({
  sku,
  requestSample,
  target = "",
  exclude = "",
  samplePrice,
  asListItem,
  guideCard = !!asListItem,
}: Props) {
  const params = new URLSearchParams({ sku, target, exclude })
  if (requestSample && sku === "promoted") params.set("sample", "1")
  const query = params.toString()
  return (
    <DisplayGroup
      key={query}
      query={query}
      sku={sku}
      samplePrice={samplePrice}
      guideCard={sku === "promoted" && guideCard}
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
  guideCard,
}: {
  query: string
  sku: AdSku
  samplePrice?: SamplePrice
  guideCard: boolean
  asListItem?: boolean
}) {
  const [items, setItems] = useState<Display[] | null>()
  const [promotedOffer, setPromotedOffer] = useState<Offer | null>(null)
  const price = promotedOffer
    ? { offer: promotedOffer, available: true }
    : samplePrice
  useEffect(() => {
    const controller = new AbortController()
    const refreshInterval = 25 * 60_000
    let timer: number | undefined
    function refreshWhenVisible() {
      if (document.hidden) {
        document.addEventListener("visibilitychange", refreshWhenVisible, {
          once: true,
          signal: controller.signal,
        })
        return
      }
      void refresh()
    }
    async function refresh() {
      let next: Display[] | null = null
      let offer: Offer | null = null
      try {
        const response = await fetch(placementEndpoint + "?" + query, {
          signal: controller.signal,
          cache: "no-store",
          credentials: "omit",
        })
        if (response.ok) {
          const result: Display[] | { items: Display[]; offer: Offer | null } =
            await response.json()
          if (Array.isArray(result)) next = result
          else {
            next = result.items
            offer = result.offer
          }
        }
      } catch {
        /* Failed delivery must not affect the organic page. */
      }
      if (controller.signal.aborted) return
      setPromotedOffer(offer)
      setItems(next)
      if (sku === "promoted" && !next?.length) {
        // A campaign may start while the directory stays open.
        timer = window.setTimeout(refreshWhenVisible, refreshInterval)
      } else if (next?.length) {
        timer = window.setTimeout(
          () => {
            setItems(guideCard ? undefined : null)
            refreshWhenVisible()
          },
          Math.max(
            1000,
            Math.min(
              refreshInterval,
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
  }, [query, sku, guideCard])
  if (items === undefined && sku === "homepage" && samplePrice)
    return <SpotlightSkeleton />
  if (!guideCard && (!items || (!items.length && !price))) return null
  const Container = asListItem ? "li" : "div"
  return (
    <Container className="campaign-placement" data-placement={sku}>
      {guideCard && (!items || (!items.length && !price)) && (
        <GuidePromotionFallback loading={items === undefined} />
      )}
      {items?.length === 0 && price && (
        <SamplePlacement sku={sku} price={price} guideCard={guideCard} />
      )}
      {items?.map((item) => (
        <SponsoredLink
          key={item.id}
          item={item}
          billboard={sku === "billboard"}
          guideCard={guideCard}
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
