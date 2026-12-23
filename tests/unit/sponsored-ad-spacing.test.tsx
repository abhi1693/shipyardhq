import { EditionCategoryNav } from "@/components/templates/public/DiscoverySidebar"
import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CarbonAd } from "@/components/molecules/CarbonAd"
import { getProductFeedPage } from "@/actions/public/products/feedPage"
import { BrowseProductRows } from "@/components/templates/public/browse/BrowseProductRows"
import { BrowseProductRowsClient } from "@/components/templates/public/browse/BrowseProductRowsClient"
import { BrowseSidebar } from "@/components/templates/public/browse/BrowseSidebar"
import { TaxonomyDetailPage } from "@/components/templates/public/common/TaxonomyDetailPage"
import { PublicAdLayout } from "@/components/templates/public/common/PublicAdLayout"
import { LaunchEdition } from "@/components/templates/public/homepage/LaunchEdition"
import { HomepageDiscoveryLayout } from "@/components/templates/public/homepage/HomepageDiscoveryLayout"
import type { ProductCardBase } from "@/components/molecules/ProductCard"

vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock("@/actions/public/products/feedPage", () => ({
  getProductFeedPage: vi.fn(),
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
    vi.mocked(getProductFeedPage).mockReset()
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
    "keeps one stable sidebar ad when %s pagination adds organic matches",
    async (kind) => {
      vi.mocked(getProductFeedPage).mockResolvedValue({
        items: [product("later")],
        hasMore: false,
      })
      const initialProducts = [product("organic")]
      const scope =
        kind === "taxonomy"
          ? { alternative: "other", pricingModel: "free" }
          : {}
      const rows = (
        <BrowseProductRowsClient
          initialProducts={initialProducts}
          initialHasMore
          initialPage={2}
          pageSize={1}
          searchParams={scope}
        />
      )
      if (kind === "taxonomy") {
        history.replaceState(null, "", "/alternatives/other")
        await render(
          <TaxonomyDetailPage
            title="Other alternatives"
            description="Tools"
            icon={null}
            total={2}
            feed={rows}
            feedTestId="feed"
            carbonPathname="/alternatives/other"
          />,
        )
      } else {
        await render(
          <>
            <CarbonAd pathname="/browse" />
            {rows}
          </>,
        )
      }
      const script = container.querySelector("script")
      expect(script).not.toBeNull()
      const button = container.querySelector<HTMLButtonElement>(
        ".browse-pagination button",
      )!
      await act(async () => button.click())
      expect(getProductFeedPage).toHaveBeenCalledWith({
        kind: "browse",
        page: 2,
        pageSize: 1,
        ...scope,
      })
      expect(
        container.querySelector('a[href="/products/later"]'),
      ).not.toBeNull()
      expect(
        container.querySelectorAll("[data-carbon-placement]"),
      ).toHaveLength(1)
      expect(container.querySelector("script")).toBe(script)
      expect(
        container.querySelector(
          "[data-product-feed-section] [data-carbon-placement]",
        ),
      ).toBeNull()
    },
  )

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
      ".edition-right > [data-public-ad-slot]:first-child",
    )!
    expect(ad.querySelector("[data-carbon-placement]")).not.toBeNull()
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
