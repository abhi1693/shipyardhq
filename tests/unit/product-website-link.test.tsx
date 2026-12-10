import { act } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ProductWebsiteLink } from "@/components/molecules/ProductWebsiteLink"

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe("ProductWebsiteLink", () => {
  let root: Root | null = null
  let container: HTMLDivElement | null = null

  afterEach(() => {
    if (root) act(() => root?.unmount())
    root = null
    container?.remove()
    container = null
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("includes the native click endpoint in the HTML before JavaScript runs", () => {
    const html = renderToStaticMarkup(
      <ProductWebsiteLink
        href="https://example.com/product"
        productSlug="a b"
        trackWithBeacon
        rel="noopener sponsored"
      >
        Visit website
      </ProductWebsiteLink>,
    )
    const link = new DOMParser()
      .parseFromString(html, "text/html")
      .querySelector("a")
    expect(link?.getAttribute("ping")).toBe("/api/products/a%20b/website-click")
    expect(link?.getAttribute("href")).toBe("https://example.com/product")
  })

  it("tracks a direct website click without replacing the direct href", async () => {
    const sendBeacon = vi.fn(() => true)
    vi.stubGlobal(
      "navigator",
      Object.create(navigator, {
        sendBeacon: { value: sendBeacon },
      }),
    )
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)

    act(() => {
      root?.render(
        <ProductWebsiteLink
          href="https://example.com/product"
          productSlug="example-product"
          trackWithBeacon
          rel="noopener noreferrer"
        >
          Visit website
        </ProductWebsiteLink>,
      )
    })

    const link = container.querySelector("a")
    expect(link).toHaveAttribute("href", "https://example.com/product")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")

    act(() => {
      link?.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    })

    expect(link).not.toHaveAttribute("ping")
    await vi.waitFor(() =>
      expect(link).toHaveAttribute(
        "ping",
        "/api/products/example-product/website-click",
      ),
    )
    expect(sendBeacon).toHaveBeenCalledExactlyOnceWith(
      "/api/products/example-product/website-click",
    )
  })

  it("falls back to a keepalive POST if a middle-click beacon is not queued", () => {
    const sendBeacon = vi.fn(() => false)
    vi.stubGlobal(
      "navigator",
      Object.create(navigator, {
        sendBeacon: { value: sendBeacon },
      }),
    )
    const fetchClick = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal("fetch", fetchClick)
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)

    act(() => {
      root?.render(
        <ProductWebsiteLink
          href="https://example.com/product"
          productSlug="example-product"
          trackWithBeacon
          rel="noopener sponsored"
        >
          Visit website
        </ProductWebsiteLink>,
      )
    })

    const link = container.querySelector("a")
    expect(link).toHaveAttribute("rel", "noopener sponsored")
    act(() => {
      link?.dispatchEvent(
        new MouseEvent("auxclick", { bubbles: true, button: 2 }),
      )
      expect(sendBeacon).not.toHaveBeenCalled()
      link?.dispatchEvent(
        new MouseEvent("auxclick", { bubbles: true, button: 1 }),
      )
    })

    expect(fetchClick).toHaveBeenCalledExactlyOnceWith(
      "/api/products/example-product/website-click",
      { method: "POST", keepalive: true },
    )
  })

  it("lets redirect-based links rely on server-side measurement", () => {
    const sendBeacon = vi.fn(() => true)
    vi.stubGlobal(
      "navigator",
      Object.create(navigator, {
        sendBeacon: { value: sendBeacon },
      }),
    )
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)

    act(() => {
      root?.render(
        <ProductWebsiteLink
          href="/r/example-product"
          productSlug="example-product"
          trackWithBeacon={false}
          rel="noopener noreferrer"
        >
          Visit website
        </ProductWebsiteLink>,
      )
    })

    act(() => {
      container
        ?.querySelector("a")
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    })

    expect(container?.querySelector("a")).not.toHaveAttribute("ping")
    expect(sendBeacon).not.toHaveBeenCalled()
  })
})
