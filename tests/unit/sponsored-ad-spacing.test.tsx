import { EditionCategoryNav } from "@/components/templates/public/DiscoverySidebar"
import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { BrowseProductRows } from "@/components/templates/public/browse/BrowseProductRows"

import { BrowseSidebar } from "@/components/templates/public/browse/BrowseSidebar"
import { TaxonomyDetailPage } from "@/components/templates/public/common/TaxonomyDetailPage"
import { PublicAdLayout } from "@/components/templates/public/common/PublicAdLayout"
import { LaunchEdition } from "@/components/templates/public/homepage/LaunchEdition"
import { HomepageDiscoveryLayout } from "@/components/templates/public/homepage/HomepageDiscoveryLayout"
import type { ProductCardBase } from "@/components/molecules/ProductCard"

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }))
vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
  useRouter: () => router,
}))
vi.mock("@/components/molecules/Placement", () => ({
  Placement: ({ sku }: { sku: string }) =>
    sku === "billboard" ? <li data-placement={sku} /> : null,
}))
vi.mock("@/actions/public/products/actions", () => ({
  getPublicProductsByCategory: vi.fn(),
}))
vi.mock("@/lib/server/analytics/productInterest", () => ({
  getProductInterestSignalsMap: vi.fn(),
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const product = (id: string) =>
  ({
    id,
    slug: id,
    name: id,
    tagline: "A useful product",
    logo: "",
    createdAt: "2026-09-08T00:00:00Z",
    categories: [],
  }) satisfies ProductCardBase
describe("Carbon and Shipyard placement boundaries", () => {
  let root: Root, container: HTMLDivElement
  let intersections: Map<Element, IntersectionObserverCallback>
  beforeEach(() => {
    vi.useFakeTimers()
    history.replaceState(null, "", "/browse")

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 700, 155),
    )
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    )
    intersections = new Map()
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private callback: IntersectionObserverCallback) {}
        observe(target: Element) {
          intersections.set(target, this.callback)
        }
        disconnect() {}
      },
    )
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    delete document.documentElement.dataset.carbonAdRequested
    delete document.documentElement.dataset.adDocumentPath
    delete document.documentElement.dataset.adDocumentReloading
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  async function render(node: ReactNode) {
    await act(async () => root.render(node))
    // Model the ad becoming visible; homepage ads intentionally wait for this.
    await act(async () => {
      for (const [target, callback] of intersections) {
        if (
          container.contains(target) &&
          target.matches("[data-carbon-placement]")
        ) {
          callback(
            [{ target, isIntersecting: true } as IntersectionObserverEntry],
            {} as IntersectionObserver,
          )
        }
      }
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
  }
  it.each([
    "/",
    "/browse",
    "/categories",
    "/categories/developer-tools",
    "/products/current",
    "/leaderboard",
    "/leaderboard/daily/2026/9/10",
    "/leaderboard/weekly/2026/37",
    "/leaderboard/monthly/2026/9",
  ])("keeps one responsive ad outside page content on %s", async (pathname) => {
    history.replaceState(null, "", pathname)
    const layout = (extraContent = false) => (
      <PublicAdLayout
        pathname={pathname}
        beforeAd={<section data-before-ad>Introduction</section>}
      >
        <div data-page-content>
          Products
          {extraContent ? <div>Next page</div> : null}
          <aside>Filters and statistics</aside>
        </div>
      </PublicAdLayout>
    )
    await render(layout())
    const placement = container.querySelector("[data-carbon-placement]")!
    const script = container.querySelector("script")
    expect(script).not.toBeNull()
    expect(placement).not.toHaveClass("hidden")
    expect(
      container.querySelector("[data-page-content] [data-carbon-placement]"),
    ).toBeNull()
    const introduction = container.querySelector("[data-before-ad]")!
    const slot = container.querySelector("[data-public-ad-slot]")!
    const content = container.querySelector("[data-page-content]")!
    expect(introduction.compareDocumentPosition(slot)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
    expect(slot.compareDocumentPosition(content)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
    await render(layout(true))
    expect(container.querySelectorAll("[data-carbon-placement]")).toHaveLength(
      1,
    )
    expect(container.querySelector("[data-carbon-placement]")).toBe(placement)
    expect(container.querySelector("script")).toBe(script)
  })

  it("keeps Browse product sections free of additional Carbon ads", async () => {
    const products = [
      product("later"),
      ...Array.from({ length: 8 }, (_, i) => product(`organic-${i}`)),
    ]
    await render(
      <>
        <BrowseSidebar />
        <BrowseProductRows products={products} />
      </>,
    )
    expect(container.querySelectorAll("[data-carbon-placement]")).toHaveLength(
      1,
    )
    expect(container.querySelectorAll("script")).toHaveLength(1)
    expect(
      container.querySelector(
        ".browse-sidebar .browse-carbon [data-carbon-placement]",
      ),
    ).not.toBeNull()
    expect(container.querySelector('a[href="/products/later"]')).not.toBeNull()
    expect(
      container.querySelector(
        "[data-product-feed-section] [data-carbon-placement]",
      ),
    ).toBeNull()
  })

  it.each(["browse", "taxonomy"])(
    "retains one Carbon embed while %s page links replace results",
    async (kind) => {
      const page = (slug: string) => {
        const feed = <BrowseProductRows products={[product(slug)]} />
        return kind === "taxonomy" ? (
          <TaxonomyDetailPage
            title="Other alternatives"
            description="Tools"
            icon={null}
            total={2}
            feed={feed}
            feedTestId="feed"
            carbonPathname="/alternatives/other"
          />
        ) : (
          <>
            <BrowseSidebar />
            {feed}
          </>
        )
      }
      if (kind === "taxonomy")
        history.replaceState(null, "", "/alternatives/other")
      await render(page("organic"))
      const script = container.querySelector("script")
      expect(script).not.toBeNull()
      await render(page("later"))
      expect(container.querySelector('a[href="/products/organic"]')).toBeNull()
      expect(
        container.querySelector('a[href="/products/later"]'),
      ).not.toBeNull()
      expect(
        container.querySelectorAll("[data-carbon-placement]"),
      ).toHaveLength(1)
      expect(container.querySelector("script")).toBe(script)
    },
  )
  it("counts a sponsored view and click even when document capture owns navigation", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal("fetch", fetch)
    const priority = {
      slug: "paid",
      id: "campaign",
      token: "sample-ticket",
      endsAt: Date.now() + 60000,
    }
    await render(
      <BrowseProductRows
        products={[product("organic"), product("paid")]}
        priority={priority}
        searchActive
      />,
    )
    const link =
      container.querySelector<HTMLAnchorElement>("[data-sponsored] a")!
    const observe = intersections.get(link)!
    act(() =>
      observe(
        [
          {
            target: link,
            isIntersecting: true,
            intersectionRatio: 0.75,
            boundingClientRect: link.getBoundingClientRect(),
            intersectionRect: new DOMRect(0, 0, 525, 155),
            rootBounds: null,
            time: 0,
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      ),
    )
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    document.addEventListener(
      "click",
      (event) => {
        event.preventDefault()
        event.stopPropagation()
      },
      { capture: true, once: true },
    )
    link.click()
    expect(
      fetch.mock.calls.map(([, opts]) => JSON.parse(opts.body).event),
    ).toEqual(["view", "click"])
  })
  it("uses absolute positions for sponsored and organic search clicks", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    )
    await render(
      <BrowseProductRows
        products={[product("paid"), product("organic")]}
        offset={50}
        searchActive
        priority={{
          slug: "paid",
          id: "campaign",
          token: "ticket",
          endsAt: Date.now() + 60000,
        }}
      />,
    )
    const events: number[] = []
    const track = (event: Event) =>
      events.push((event as CustomEvent).detail.params.result_position)
    window.addEventListener("shipyard:discovery-usage", track)
    try {
      for (const link of container.querySelectorAll(
        ".browse-product-title a",
      )) {
        link.dispatchEvent(
          new MouseEvent("auxclick", { button: 1, bubbles: true }),
        )
      }
      expect(events).toEqual([51, 52])
    } finally {
      window.removeEventListener("shipyard:discovery-usage", track)
    }
  })
  it("moves a single eligible match, keeps four organic rows before promotion and restores order at expiry", async () => {
    const products = ["a", "b", "c", "d", "e", "f"].map(product)
    const priority = {
      slug: "e",
      id: "ad",
      token: "ticket",
      endsAt: Date.now() + 2000,
    }
    const list = (
      <BrowseProductRows
        searchActive
        products={products}
        priority={priority}
        promotion={<div data-placement="promoted" />}
      />
    )
    await render(list)
    const links = () =>
      Array.from(
        container.querySelectorAll(".browse-product-title a"),
        (a) => a.textContent,
      )
    expect(links()).toEqual(["e", "a", "b", "c", "d", "f"])
    expect(container.querySelectorAll("[data-sponsored]")).toHaveLength(1)
    expect(
      container.querySelector(".browse-list")?.children[5],
    ).toHaveAttribute("data-placement", "promoted")
    expect(container.querySelector("[data-sponsored] a")).toHaveAttribute(
      "href",
      "/products/e",
    )
    await act(async () =>
      vi.advanceTimersByTimeAsync(2001).then(() => undefined),
    )
    expect(router.refresh).toHaveBeenCalledOnce()
    expect(links()).toEqual(["a", "b", "c", "d", "e", "f"])
    expect(container.querySelector("[data-sponsored]")).toBeNull()
  })
  it("keeps both discovery columns useful without launches or highlights", async () => {
    history.replaceState(null, "", "/")
    await render(
      <HomepageDiscoveryLayout
        hero={<h1>Shipyard HQ</h1>}
        categories={null}
        sponsors={<div data-placement="homepage" />}
      >
        <LaunchEdition items={[]} week="2026-09-07" currentWeek="2026-09-07" />
      </HomepageDiscoveryLayout>,
    )
    const columns = container.querySelector(".edition-content")!
    expect(columns.previousElementSibling).toHaveTextContent("Shipyard HQ")
    expect(columns.querySelector(":scope > .edition-left")).toHaveTextContent(
      "Explore",
    )
    expect(
      columns.querySelector(":scope > .edition-right .edition-tools"),
    ).toHaveAccessibleName("Launch tools")
    expect(columns.querySelectorAll(".edition-tools li a")).toHaveLength(3)
    const feed = columns.querySelector(":scope > .edition-feed")!
    expect(feed.firstElementChild).toHaveAttribute("data-placement", "homepage")
    expect(feed.querySelector("[data-placement=billboard]")).toBeTruthy()
    expect(feed).toHaveTextContent("Example listing")
  })

  it("shows tools from different launch days in one weekly list with Carbon in the sidebar", async () => {
    history.replaceState(null, "", "/")
    await render(
      <HomepageDiscoveryLayout
        categories={
          <EditionCategoryNav
            categories={[
              { name: "Design", slug: "design", icon: "palette" },
              { name: "Other tools", slug: "other-tools", icon: "legacy-key" },
            ]}
          />
        }
        sponsors={null}
      >
        <LaunchEdition
          items={[
            ...Array.from({ length: 24 }, (_, i) => product(`today-${i}`)),
            {
              ...product("yesterday"),
              createdAt: "2026-09-07T00:00:00Z",
              isEditorPick: true,
            },
          ]}
          week="2026-09-07"
          currentWeek="2026-09-07"
        />
      </HomepageDiscoveryLayout>,
    )
    const sidebar = container.querySelector(".edition-left")!
    const ad = container.querySelector(
      ".edition-right > .edition-tools:first-child + [data-public-ad-slot]",
    )!
    const script = ad.querySelector<HTMLScriptElement>("#_carbonads_js")!
    expect(script.src).toBe(
      "https://cdn.carbonads.com/carbon.js?serve=CWBI4KJN&placement=shipyardhqdev&format=cover",
    )
    expect(script.async).toBe(true)
    expect(script.type).toBe("text/javascript")
    expect(script.parentElement).toHaveStyle({ minHeight: "280px" })
    expect(sidebar.querySelector("[data-carbon-placement]")).toBeNull()
    const categories = sidebar.querySelector(
      '[aria-label="Discover by category"]',
    )!
    expect(categories.previousElementSibling).toHaveTextContent("Explore")
    for (const link of categories.querySelectorAll("a")) {
      expect(link).toHaveAccessibleName(link.textContent!)
      expect(link.querySelector('[aria-hidden="true"] svg')).not.toBeNull()
    }
    expect(sidebar).not.toHaveTextContent("Launching a product?")
    expect(container.querySelector(".edition-row button")).toBeNull()
    expect(container.querySelector(".edition-row")).not.toHaveTextContent(
      /points|score/i,
    )
    const list = container.querySelector(
      '[data-product-feed-section="weekly"]',
    )!
    const rows = [...list.children]
    expect(rows).toHaveLength(26)
    expect(rows[4]).toHaveAttribute("data-placement", "billboard")
    expect(rows[0].id).toBe("day-2026-09-08")
    expect(rows.at(-1)?.id).toBe("day-2026-09-07")
    expect(rows.at(-1)?.querySelector(".edition-pick")).toHaveTextContent(
      "Editor’s pick",
    )
    expect(
      list.querySelectorAll('.edition-copy > a[href^="/products/"]'),
    ).toHaveLength(25)
    expect(list.querySelector("#launch-yesterday")).toHaveTextContent(
      "yesterday",
    )
    expect(list).toHaveAccessibleName("New on Shipyard")
    expect(container).toHaveTextContent("25 tools this week")
    expect(container.querySelector('a[href*="#day-"]')).toBeNull()
    expect(container.querySelectorAll("[data-carbon-placement]")).toHaveLength(
      1,
    )
    expect(container.querySelectorAll("script")).toHaveLength(1)
    expect(
      container.querySelector(
        "[data-product-feed-section] [data-carbon-placement]",
      ),
    ).toBeNull()
  })

  it("keeps recent products first during a quiet week and inserts one billboard after four", async () => {
    const recent = Array.from({ length: 6 }, (_, i) => ({
      slug: "recent-" + i,
      name: "Recent " + i,
      logo: "",
      tagline: null,
      launchedAt: new Date("2026-09-02"),
    }))
    await render(
      <LaunchEdition
        items={[]}
        week="2026-09-07"
        currentWeek="2026-09-07"
        recent={recent}
      />,
    )
    expect(container).not.toHaveTextContent(/No launches|0 tools/i)
    const list = container.querySelector(".edition-rows")!
    expect(list).toHaveAccessibleName("Recently launched")
    expect(list.children[0]).toHaveTextContent("Recent 0")
    expect(list.children[4]).toHaveAttribute("data-placement", "billboard")
    expect(list.children[5]).toHaveTextContent("Recent 4")
    expect(
      container.querySelectorAll("[data-placement=billboard]"),
    ).toHaveLength(1)
  })

  it("shows the billboard alone on an empty current feed, never on an archive", async () => {
    for (const current of [true, false]) {
      await render(
        <LaunchEdition
          items={[]}
          week="2026-09-07"
          currentWeek={current ? "2026-09-07" : "2026-09-14"}
        />,
      )
      expect(
        Boolean(container.querySelector("[data-placement=billboard]")),
      ).toBe(current)
    }
  })

  it("shows Carbon and filter controls in the taxonomy sidebar", async () => {
    history.replaceState(null, "", "/platforms/web")
    await render(
      <TaxonomyDetailPage
        title="Web products"
        description="Tools"
        icon={null}
        total={5}
        feed={<span>Products</span>}
        filters={
          <fieldset>
            <legend>Sort by</legend>
          </fieldset>
        }
        feedTestId="feed"
        carbonPathname="/platforms/web"
      />,
    )
    expect(
      container.querySelectorAll(
        "aside [data-public-ad-slot] [data-carbon-placement]",
      ),
    ).toHaveLength(1)
    expect(container.querySelector("aside legend")).toHaveTextContent("Sort by")
    expect(container.querySelector("aside [rel~=sponsored]")).toBeNull()
    expect(container.querySelectorAll("script")).toHaveLength(1)
  })
})
