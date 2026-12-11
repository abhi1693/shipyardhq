import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import ProductFeedCard from "@/components/molecules/ProductFeedCard"

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const baseItem: HomepageFeedItem = {
  id: "product-1",
  slug: "example-product",
  name: "Example Product",
  sponsoredWebsiteUrl: "https://example.com/launch",
  logo: "/brand.png",
  tagline: "A useful product.",
  createdAt: "2026-08-08T00:00:00.000Z",
  updatedAt: "2026-08-08T00:00:00.000Z",
  badges: [],
  category: null,
  categorySlug: null,
  categories: [],
  upvoteCount: 0,
  scoreCount: 0,
  isSponsored: false,
  isVoted: false,
  isVerified: false,
  shuffleRank: 0,
}

describe("ProductFeedCard", () => {
  let root: Root | null = null
  let container: HTMLDivElement | null = null

  afterEach(() => {
    if (root) act(() => root?.unmount())
    vi.unstubAllGlobals()
    root = null
    container?.remove()
    container = null
  })

  function renderCard(item: HomepageFeedItem) {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)

    act(() => {
      root?.render(<ProductFeedCard item={item} />)
    })

    return container.querySelector<HTMLAnchorElement>(
      '[data-testid="homepage-feed-card"]',
    )
  }

  it("keeps regular cards on the product detail page", () => {
    const link = renderCard(baseItem)

    expect(link).toHaveAttribute("href", "/products/example-product")
    expect(link).not.toHaveAttribute("target")
  })

  it("links sponsored cards directly to the website and records one click", () => {
    const beacon = vi.fn(() => true)
    vi.stubGlobal(
      "navigator",
      Object.create(navigator, { sendBeacon: { value: beacon } }),
    )
    const link = renderCard({
      ...baseItem,
      isSponsored: true,
      variant: "sponsored",
    })

    expect(link).toHaveAttribute("href", "https://example.com/launch")
    expect(beacon).not.toHaveBeenCalled()
    act(() => {
      link?.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    })
    expect(beacon).toHaveBeenCalledExactlyOnceWith(
      "/api/products/example-product/website-click",
    )
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer sponsored")
  })

  it("opens the product profile when a sponsored destination is unavailable", () => {
    const link = renderCard({
      ...baseItem,
      isSponsored: true,
      sponsoredWebsiteUrl: null,
    })
    expect(link).toHaveAttribute("href", "/products/example-product")
    expect(link).not.toHaveAttribute("target")
  })
})
