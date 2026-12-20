"use client"
import { useEffect, useRef, useState } from "react"
import type { Creative } from "@/lib/commerce/creative"
import { measurePlacement, placementEndpoint } from "@/lib/commerce/impressions"
import type { AdSku } from "@/lib/commerce/catalog"
import { ServiceArtwork } from "./ServiceArtwork"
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

type Props = {
  sku: AdSku
  target?: string
  exclude?: string
  asListItem?: boolean
}
export function Placement({
  sku,
  target = "",
  exclude = "",
  asListItem,
}: Props) {
  const query = new URLSearchParams({ sku, target, exclude }).toString()
  return (
    <DisplayGroup key={query} query={query} sku={sku} asListItem={asListItem} />
  )
}

// Public pages can be cached for longer than a campaign. Check eligibility
// outside the page cache and refresh open tabs when the run ends.
function DisplayGroup({
  query,
  sku,
  asListItem,
}: {
  query: string
  sku: AdSku
  asListItem?: boolean
}) {
  const [items, setItems] = useState<Display[]>([])
  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined
    async function refresh() {
      let next: Display[] = []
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
      if (next.length) {
        timer = window.setTimeout(
          () => {
            setItems([])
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
  if (!items.length) return null
  const Container = asListItem ? "li" : "div"
  return (
    <Container className="campaign-placement" data-placement={sku}>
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
