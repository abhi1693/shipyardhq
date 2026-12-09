import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { CarbonAd } from "@/components/molecules/CarbonAd"
import { getProductFeedPage } from "@/actions/public/products/feedPage"
import { getPartnerSpotlightProducts } from "@/actions/public/products/featured"
import { BrowseProductRows } from "@/components/templates/public/browse/BrowseProductRows"
import { BrowseProductRowsClient } from "@/components/templates/public/browse/BrowseProductRowsClient"
import { BrowseSidebar } from "@/components/templates/public/browse/BrowseSidebar"
import { TaxonomyProductGridFeed } from "@/components/templates/public/common/TaxonomyProductGridFeed"
import { TaxonomyDetailPage } from "@/components/templates/public/common/TaxonomyDetailPage"
import { PublicAdLayout } from "@/components/templates/public/common/PublicAdLayout"
import {
  WeeklySponsorShelf,
  WeeklySponsorOverflow,
} from "@/components/templates/public/homepage/WeeklySponsorShelf"
import { LaunchEdition } from "@/components/templates/public/homepage/LaunchEdition"
import {
  EditionCategoryNav,
  HomepageDiscoveryLayout,
} from "@/components/templates/public/homepage/HomepageDiscoveryLayout"
import { ProductProfileLayout } from "@/components/templates/public/products/detail/ProductProfileLayout"
import { DetailPromotionSlot } from "@/components/templates/public/products/detail/server-components"
import type { ProductCardBase } from "@/components/molecules/ProductCard"

vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock("@/actions/public/products/feedPage", () => ({
  getProductFeedPage: vi.fn(),
}))
vi.mock("@/actions/public/products/featured", () => ({
  getPartnerSpotlightProducts: vi.fn(),
}))
vi.mock("@/actions/public/products/actions", () => ({
  getPublicProductsByCategory: vi.fn(),
  getPublicProductsByUseCase: vi.fn(),
}))
vi.mock("@/lib/server/analytics/productInterest", () => ({
  getProductInterestSignalsMap: vi.fn(),
}))
vi.mock("@/components/molecules/ProductUpvoteBadge", () => ({
  default: () => null,
}))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const product = (id: string, sponsored = false) =>
  ({
    id,
    slug: id,
    name: id,
    tagline: "A useful product",
    logo: "",
    sponsored,
    createdAt: "2026-09-08T00:00:00Z",
    scoreCount: 10,
    categories: [],
  }) satisfies ProductCardBase
describe("Single Carbon placement with sponsored products", () => {
  let root: Root, container: HTMLDivElement
  let intersections: Map<Element, IntersectionObserverCallback>
  beforeEach(() => {
    vi.useFakeTimers()
    history.replaceState(null, "", "/browse")
    vi.mocked(getProductFeedPage).mockReset()
    vi.mocked(getPartnerSpotlightProducts).mockReset()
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
  async function loadNextPage() {
    const target = container.querySelector(
      '[data-testid="browse-infinite-scroll-trigger"]',
    )!
    expect(target).not.toBeNull()
    await act(async () =>
      intersections.get(target)?.(
        [{ target, isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      ),
    )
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
      product("paid", true),
      ...Array.from({ length: 8 }, (_, i) => product(`organic-${i}`)),
    ]
    await render(
      <>
        <BrowseSidebar lead={null} />
        <BrowseProductRows products={products} />
      </>,
    )
    expect(container.querySelectorAll("[data-carbon-placement]")).toHaveLength(
      1,
    )
    expect(container.querySelectorAll("script")).toHaveLength(1)
    expect(
      container.querySelector(
        ".browse-weekly + .browse-carbon [data-carbon-placement]",
      ),
    ).not.toBeNull()
    expect(
      container.querySelector('a[href="/r/sponsored/paid"]'),
    ).not.toBeNull()
    expect(
      container.querySelector(
        "[data-product-feed-section] [data-carbon-placement]",
      ),
    ).toBeNull()
  })

  it.each(["browse", "taxonomy"])(
    "keeps one stable sidebar ad when %s pagination adds a sponsor",
    async (kind) => {
      vi.mocked(getProductFeedPage).mockResolvedValue({
        items: [product("paid", true)],
        hasMore: false,
      })
      const initialProducts = [product("organic")]
      await render(
        <>
          <CarbonAd pathname="/browse" />
          {kind === "browse" ? (
            <BrowseProductRowsClient
              initialProducts={initialProducts}
              initialHasMore
              initialPage={2}
              pageSize={1}
              searchParams={{}}
            />
          ) : (
            <TaxonomyProductGridFeed
              products={initialProducts}
              hasMore
              initialPage={2}
              pageSize={1}
              searchParams={{}}
              emptyTitle="Empty"
            />
          )}
        </>,
      )
      const script = container.querySelector("script")
      expect(script).not.toBeNull()
      if (kind === "browse") {
        const button = container.querySelector<HTMLButtonElement>(
          ".browse-pagination button",
        )!
        expect(button).toHaveTextContent("Load more")
        await act(async () => button.click())
      } else {
        await loadNextPage()
      }
      expect(
        container.querySelector('a[href="/r/sponsored/paid"]'),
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

  it("keeps every booked weekly sponsor reachable after the first four slots", async () => {
    const sponsors = ["lead", "two", "three", "four", "five"].map((id) =>
      product(id),
    )
    await render(
      <HomepageDiscoveryLayout
        categories={[]}
        sponsors={<WeeklySponsorShelf sponsors={sponsors} />}
        sponsorOverflow={<WeeklySponsorOverflow sponsors={sponsors} />}
      >
        Launch feed
      </HomepageDiscoveryLayout>,
    )
    const cards = [...container.querySelectorAll(".edition-sponsor-card")]
    expect(cards.map((card) => card.getAttribute("href"))).toEqual(
      sponsors.map((p) => `/r/sponsored/${p.slug}`),
    )
    expect(
      cards.filter((card) => card.closest(".edition-first-screen")),
    ).toHaveLength(4)
    expect(cards.filter((card) => !card.closest("details"))).toHaveLength(4)
    expect(
      cards.every((card) => card.getAttribute("rel")?.includes("sponsored")),
    ).toBe(true)
    expect(container.querySelector("summary")).toHaveTextContent(
      "1 more partner",
    )
  })
  it.each([0, 1, 2, 3, 4])(
    "displays four slots when %i sponsors are booked",
    async (count) => {
      const sponsors = Array.from({ length: count }, (_, index) =>
        product(`booked-${index}`),
      )
      await render(
        <WeeklySponsorShelf
          sponsors={sponsors}
          offer={{ price: "$49", includedInPro: true }}
        />,
      )
      const slots = container.querySelector(".edition-sponsor-grid")!
      expect(slots.children).toHaveLength(4)
      expect(slots.querySelectorAll(".edition-sponsor-card")).toHaveLength(
        count,
      )
      const openSlots = slots.querySelectorAll(
        'a[href="/pricing#weekly-sponsor"]',
      )
      expect(openSlots).toHaveLength(4 - count)
      for (const slot of openSlots) {
        expect(slot).toHaveAccessibleName(/\$49 per week/)
      }
      expect(slots.querySelectorAll(".edition-open-price")).toHaveLength(
        4 - count,
      )
      expect(container.querySelector("details")).toBeNull()
    },
  )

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
        sponsors={<aside>Weekly sponsors</aside>}
      >
        <LaunchEdition
          items={[
            ...Array.from({ length: 24 }, (_, i) => product(`today-${i}`)),
            {
              ...product("yesterday"),
              createdAt: "2026-09-07T00:00:00Z",
              isEditorPick: true,
            },
            {
              ...product("paid"),
              createdAt: "2026-09-07T00:00:00Z",
              isSponsored: true,
            },
          ]}
          week="2026-09-07"
          currentWeek="2026-09-07"
          promoted={[
            product("today-22"),
            product("partner"),
            product("partner"),
          ]}
        />
      </HomepageDiscoveryLayout>,
    )
    const sidebar = container.querySelector(".edition-left")!
    const ad = container.querySelector(
      ".edition-right > [data-public-ad-slot]:last-child",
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
    expect(rows).toHaveLength(27)
    expect(
      rows
        .slice(0, 3)
        .map((row) => row.querySelector(".edition-copy > a")?.textContent),
    ).toEqual(["today-22", "paid", "partner"])
    expect(
      rows.slice(0, 3).every((row) => row.hasAttribute("data-sponsored")),
    ).toBe(true)
    expect(
      rows.slice(3).some((row) => row.hasAttribute("data-sponsored")),
    ).toBe(false)
    expect(rows[3].id).toBe("day-2026-09-08")
    expect(rows.at(-1)?.id).toBe("day-2026-09-07")
    expect(rows.at(-1)?.querySelector(".edition-pick")).toHaveTextContent(
      "Editor’s pick",
    )
    expect(
      list.querySelectorAll('.edition-copy > a[href^="/products/"]'),
    ).toHaveLength(26)
    expect(list.querySelector("#launch-yesterday")).toHaveTextContent(
      "yesterday",
    )
    expect(
      list.querySelectorAll('a[href="/r/sponsored/partner"]'),
    ).toHaveLength(1)
    expect(list).toHaveAccessibleName("New on Shipyard")
    expect(container).toHaveTextContent("26 tools this week")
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
    expect(
      container.querySelector('a[href="/r/sponsored/paid"]'),
    ).not.toBeNull()
  })

  it("keeps a booked placement visible during a week with no launches", async () => {
    await render(
      <LaunchEdition
        items={[]}
        week="2026-09-07"
        currentWeek="2026-09-07"
        promoted={[product("partner")]}
      />,
    )
    expect(container).toHaveTextContent("0 tools this week")
    expect(container).toHaveTextContent("No launches for this week yet.")
    expect(container.querySelectorAll(".edition-row")).toHaveLength(1)
    expect(
      container.querySelector(".edition-row[data-sponsored] a"),
    ).toHaveAttribute("href", "/r/sponsored/partner")
  })

  it.each([
    { current: "current", expected: "weekly", label: "Weekly sponsor" },
    { current: "weekly", expected: "partner", label: "Partner spotlight" },
  ])(
    "shows the booked sponsor without promoting a product on its own page ($current)",
    async ({ current, expected, label }) => {
      vi.mocked(getPartnerSpotlightProducts).mockResolvedValue([
        product("weekly"),
        product("partner"),
      ])
      await render(
        await DetailPromotionSlot({
          currentProductSlug: current,
          weeklyLead: {
            ...product("weekly"),
            websiteUrl: "https://weekly.example",
            bannerImage: null,
          },
        }),
      )
      const placement = container.querySelector("section")
      expect(placement?.getAttribute("aria-label")).toBe(label)
      expect(placement?.querySelector("a")?.getAttribute("href")).toBe(
        `/r/sponsored/${expected}`,
      )
    },
  )
  it.each([true, false])(
    "keeps one product-page Carbon ad outside the optional spotlight sidebar (sponsor=%s)",
    async (sponsored) => {
      history.replaceState(null, "", "/products/current")
      vi.mocked(getPartnerSpotlightProducts).mockResolvedValue(
        sponsored ? [product("paid", true)] : [],
      )
      const spotlightContent = await DetailPromotionSlot({
        currentProductSlug: "current",
      })
      await render(
        <ProductProfileLayout pathname="/products/current">
          <aside data-product-sidebar>{spotlightContent}</aside>
        </ProductProfileLayout>,
      )
      const spotlight = container
        .querySelector('a[href="/r/sponsored/paid"]')
        ?.closest("section")
      expect(Boolean(spotlight)).toBe(sponsored)
      expect(
        container.querySelectorAll("[data-carbon-placement]"),
      ).toHaveLength(1)
      expect(container.querySelectorAll("script")).toHaveLength(1)
      expect(
        container.querySelector(
          "[data-product-sidebar] [data-carbon-placement]",
        ),
      ).toBeNull()
      expect(
        container.querySelector(
          "[data-public-ad-slot] [data-carbon-placement]",
        ),
      ).not.toBeNull()
    },
  )

  it.each([true, false])(
    "keeps one taxonomy Carbon ad outside the optional sponsors sidebar (sponsor=%s)",
    async (sponsored) => {
      await render(
        <TaxonomyDetailPage
          title="Directory"
          description="Tools"
          icon={null}
          primaryCta={{ href: "/browse", label: "Browse" }}
          secondaryCta={{ href: "/browse", label: "More" }}
          tertiaryCta={{ href: "/browse", label: "All" }}
          stats={[]}
          feed={<span>Products</span>}
          feedTestId="feed"
          carbonPathname="/browse"
          sponsorProducts={sponsored ? [product("paid", true)] : []}
        />,
      )
      const sponsors = container
        .querySelector('aside a[href="/r/sponsored/paid"]')
        ?.closest("section")
      expect(Boolean(sponsors)).toBe(sponsored)
      expect(
        container.querySelectorAll("aside [data-carbon-placement]"),
      ).toHaveLength(1)
      expect(container.querySelectorAll("script")).toHaveLength(1)
      expect(
        container.querySelector(
          "[data-public-ad-slot] [data-carbon-placement]",
        ),
      ).not.toBeNull()
      expect(
        sponsors?.parentElement?.querySelector("[data-carbon-placement]"),
      ).toBeFalsy()
    },
  )
})
