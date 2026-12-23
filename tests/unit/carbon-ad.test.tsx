import { act, StrictMode, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CarbonAd } from "@/components/molecules/CarbonAd"
import { CARBON_SCRIPT_URL } from "@/lib/ads/config"

vi.mock("next/navigation", () => ({ usePathname: () => location.pathname }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

describe("Standard Carbon embed", () => {
  let root: Root
  let container: HTMLDivElement
  let resize: () => void
  let intersect: (entries: { isIntersecting: boolean }[]) => void
  let intersections: (typeof intersect)[]

  beforeEach(() => {
    vi.useFakeTimers()
    intersections = []
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 360, 155),
    )
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resize = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        callback: typeof intersect
        constructor(callback: typeof intersect) {
          this.callback = callback
          intersect = callback
          intersections.push(callback)
        }
        observe() {}
        disconnect() {
          intersections = intersections.filter(
            (callback) => callback !== this.callback,
          )
        }
      },
    )
    history.replaceState(null, "", "/browse")
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    delete document.documentElement.dataset.adDocumentPath
    delete document.documentElement.dataset.adDocumentReloading
    delete document.documentElement.dataset.carbonAdRequested
    history.replaceState(null, "", "/")
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  async function render(node: ReactNode = <CarbonAd pathname="/browse" />) {
    await act(async () => root.render(<StrictMode>{node}</StrictMode>))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
  }

  it("reserves the standard placeholder height on the homepage until delivery settles", async () => {
    history.replaceState(null, "", "/")
    await render(<CarbonAd pathname="/" placeholderTimeoutMs={1500} />)
    const slot = container.querySelector<HTMLElement>(
      "[data-carbon-placement]",
    )!
    expect(slot.style.minHeight).toBe("155px")
    act(() => intersect([{ isIntersecting: true }]))
    expect(slot.querySelector("[data-shimmer]")).toBeTruthy()
    expect(slot.style.minHeight).toBe("155px")
    await act(async () => vi.advanceTimersByTimeAsync(1500))
    expect(slot.querySelector("[data-shimmer]")).toBeNull()
    expect(slot.style.minHeight).toBe("")
    expect(slot.querySelectorAll("script")).toHaveLength(1)
  })

  it("waits for the homepage placement to enter the viewport", async () => {
    history.replaceState(null, "", "/")
    await render(<CarbonAd pathname="/" variant="cover" />)
    expect(container.querySelector("script")).toBeNull()
    expect(container.querySelector("[data-shimmer]")).toBeNull()
    act(() => intersect([{ isIntersecting: true }]))
    expect(container.querySelector("[data-shimmer]")).toBeTruthy()
    expect(container.querySelectorAll("script")).toHaveLength(1)
    act(() => intersect([{ isIntersecting: true }]))
    expect(container.querySelectorAll("script")).toHaveLength(1)
  })

  it.each(["/tools/image-format-converter", "/member/products/shipyard-hq"])(
    "loads one responsive ad on %s",
    async (pathname) => {
      history.replaceState(null, "", pathname)
      await render(<CarbonAd pathname={pathname} variant="banner" />)
      expect(container.querySelectorAll("script")).toHaveLength(1)
      expect(container.firstElementChild).not.toHaveClass("hidden")
    },
  )

  it("does not load a product detail ad on another member page", async () => {
    history.replaceState(null, "", "/member/products")
    await render(
      <CarbonAd pathname="/member/products/example" variant="banner" />,
    )
    expect(container.querySelector("script")).toBeNull()
    expect(document.documentElement.dataset.carbonAdRequested).toBeUndefined()
  })

  it.each([320, 768, 1024, 1366])(
    "loads the default placement at %ipx without refreshing on resize",
    async (width) => {
      vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue(
        new DOMRect(0, 0, width, 155),
      )
      await render()
      const script = container.querySelector("script")
      expect(script).not.toBeNull()
      expect(container.firstElementChild).not.toHaveClass("hidden")
      act(() => resize())
      expect(container.querySelectorAll("script")).toHaveLength(1)
      expect(container.querySelector("script")).toBe(script)
    },
  )

  it("loads the hosted standard embed once in Strict Mode", async () => {
    const appended = vi.spyOn(HTMLElement.prototype, "appendChild")
    await render()
    const script = container.querySelector("script")!
    expect(script.id).toBe("_carbonads_js")
    expect(script.src).toBe(CARBON_SCRIPT_URL)
    expect(script.async).toBe(true)
    expect(container.querySelector("style")).toBeNull()
    await render()
    expect(container.querySelector("script")).toBe(script)
    expect(
      appended.mock.calls.filter(([node]) => node === script),
    ).toHaveLength(1)
  })

  it("allows only one ad even when multiple placements mount together", async () => {
    await render(
      <>
        <CarbonAd pathname="/browse" />
        <CarbonAd pathname="/browse" />
      </>,
    )
    expect(container.querySelectorAll("script")).toHaveLength(1)
    expect(container.querySelectorAll("[data-carbon-placement]")).toHaveLength(
      1,
    )
  })

  it("does not request another ad after unmount and remount", async () => {
    await render()
    await render(null)
    await render()
    expect(container.innerHTML).toBe("")
    expect(document.documentElement.dataset.carbonAdRequested).toBe("true")
  })

  it("does not refresh on same-path filters or viewport changes", async () => {
    await render()
    const script = container.querySelector("script")
    history.replaceState(null, "", "/browse?q=tools")
    await render()
    act(() => resize())
    expect(container.querySelector("script")).toBe(script)
  })

  it("makes no request in a hidden container and loads once when visible", async () => {
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue(
      new DOMRect(),
    )
    await render()
    expect(container.querySelector("script")).toBeNull()
    expect(document.documentElement.dataset.adDocumentPath).toBeUndefined()
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue(
      new DOMRect(0, 0, 360, 155),
    )
    act(() => resize())
    act(() => resize())
    expect(container.querySelector("script")).toBeNull()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    expect(container.querySelectorAll("script")).toHaveLength(1)
  })

  it("cancels a queued resize load when the placement unmounts", async () => {
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue(
      new DOMRect(),
    )
    await render()
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue(
      new DOMRect(0, 0, 360, 155),
    )
    act(() => resize())
    await render(null)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(16)
    })
    expect(document.documentElement.dataset.carbonAdRequested).toBeUndefined()
    expect(document.documentElement.dataset.adDocumentPath).toBeUndefined()
  })

  it("rejects the tools index, unknown tools and stale discovery paths", async () => {
    for (const path of ["/tools", "/tools/unknown"]) {
      history.replaceState(null, "", path)
      await render(<CarbonAd pathname={path} />)
      expect(container.innerHTML).toBe("")
    }
    history.replaceState(null, "", "/tools")
    await render()
    expect(container.querySelector("script")).toBeNull()
    expect(document.documentElement.dataset.carbonAdRequested).toBeUndefined()
  })

  it("keeps the reservation until the creative arrives, then clears its shimmer", async () => {
    await render()
    const script = container.querySelector("script")!
    const placement = container.querySelector("[data-carbon-placement]")!
    act(() => script.dispatchEvent(new Event("load")))
    expect(placement).toHaveAttribute("aria-busy", "true")
    expect(placement.querySelector("[data-shimmer]")).toBeTruthy()
    const creative = document.createElement("div")
    creative.id = "carbonads"
    await act(async () => {
      script.parentElement!.appendChild(creative)
    })
    expect(placement).toHaveAttribute("aria-busy", "false")
    expect(placement.querySelector("[data-shimmer]")).toBeNull()
    expect(placement.querySelector("#carbonads")).toBe(creative)
    expect(container.querySelectorAll("script")).toHaveLength(1)
  })

  it("stops shimmering after a no-fill while keeping the host for a late creative", async () => {
    await render()
    const script = container.querySelector("script")
    await act(async () => vi.advanceTimersByTimeAsync(10000))
    expect(container.querySelector("[data-shimmer]")).toBeNull()
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "false")
    expect(container.querySelector("script")).toBe(script)
  })

  it("reserves the cover host and clears the placeholder on delivery", async () => {
    const path = "/guides/product-demo-video"
    history.replaceState(null, "", path)
    await render(<CarbonAd pathname={path} variant="cover" />)
    const script = container.querySelector("script")!
    expect(script.src).toBe(
      "https://cdn.carbonads.com/carbon.js?serve=CWBI4KJN&placement=shipyardhqdev&format=cover",
    )
    expect(script.parentElement).toHaveStyle({ minHeight: "280px" })
    expect(script.id).toBe("_carbonads_js")
    expect(script.async).toBe(true)
    const ad = document.createElement("div")
    ad.id = "carbon-cover"
    await act(async () => {
      script.after(ad)
    })
    expect(container.querySelector("[data-shimmer]")).toBeNull()
    expect(container.querySelectorAll("script")).toHaveLength(1)
  })

  it("ends the guide placeholder without cancelling late Carbon delivery", async () => {
    const path = "/guides/product-demo-video"
    history.replaceState(null, "", path)
    await render(
      <CarbonAd pathname={path} variant="cover" placeholderTimeoutMs={1500} />,
    )
    const script = container.querySelector("script")!
    expect(container.querySelector("[data-shimmer]")).toBeTruthy()
    await act(async () => vi.advanceTimersByTimeAsync(1500))
    expect(container.querySelector("[data-shimmer]")).toBeNull()
    const ad = document.createElement("div")
    ad.id = "carbonads"
    await act(async () => {
      script.after(ad)
    })
    expect(container.querySelector("#carbonads")).toBe(ad)
    expect(container.querySelectorAll("script")).toHaveLength(1)
  })

  it("preserves reserved space on blocked loads and never retries", async () => {
    await render()
    act(() =>
      container.querySelector("script")!.dispatchEvent(new Event("error")),
    )
    expect(container.firstElementChild).toHaveStyle({ minHeight: "155px" })
    expect(container.querySelector("[data-shimmer]")).toBeNull()
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "false")
    const script = container.querySelector("script")
    await render()
    expect(container.querySelector("script")).toBe(script)
    await render(null)
    await render()
    expect(container.innerHTML).toBe("")
  })

  it("uses the supplied Cover tag for the homepage slot", async () => {
    history.replaceState(null, "", "/")
    await render(<CarbonAd pathname="/" variant="cover" />)
    act(() => intersect([{ isIntersecting: true }]))
    const script = container.querySelector("script")!
    expect(new URL(script.src).searchParams.get("serve")).toBe("CWBI4KJN")
    expect(new URL(script.src).searchParams.get("placement")).toBe(
      "shipyardhqdev",
    )
    expect(new URL(script.src).searchParams.get("format")).toBe("cover")
    expect(container.firstElementChild).not.toHaveClass("hidden")
    await render(<CarbonAd pathname="/" variant="cover" />)
    expect(container.querySelector("script")).toBe(script)
  })

  it("shares the one-ad document limit between homepage and sidebar placements", async () => {
    history.replaceState(null, "", "/")
    await render(
      <>
        <CarbonAd pathname="/" variant="cover" />
        <CarbonAd pathname="/" />
      </>,
    )
    act(() =>
      intersections.forEach((callback) => callback([{ isIntersecting: true }])),
    )
    expect(container.querySelectorAll("[data-carbon-placement]")).toHaveLength(
      1,
    )
    expect(container.querySelectorAll("script")).toHaveLength(1)
  })

  it("cancels an unmounted slot before loading the script", async () => {
    act(() => root.render(<CarbonAd pathname="/browse" />))
    act(() => root.render(null))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(document.documentElement.dataset.carbonAdRequested).toBeUndefined()
    expect(document.documentElement.dataset.adDocumentPath).toBeUndefined()
  })
})
