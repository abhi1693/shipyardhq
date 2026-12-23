import { afterEach, describe, expect, it, vi } from "vitest"
import { getDiscoveryCollections } from "@/lib/server/search/discovery-collections"
import { POST } from "@/app/api/discovery/search/route"
import {
  discoveryResults,
  prioritizeSearch,
} from "@/lib/server/search/discovery-results"
import { getSearchPlacements } from "@/lib/server/commerce/delivery"
import { SEARCH_PREVIEW_LIMIT } from "@/lib/site-search"
import { getCatalogSearchMakers } from "@/lib/server/search/catalog-makers"
import { getCatalogSearchProducts } from "@/lib/server/search/catalog-products"

vi.mock("@/lib/server/search/catalog-makers", () => ({
  getCatalogSearchMakers: vi.fn(async () => []),
}))

vi.mock("@/lib/server/search/catalog-products", () => ({
  getCatalogSearchProducts: vi.fn(async () => []),
}))

vi.mock("@/lib/server/search/discovery-collections", () => ({
  getDiscoveryCollections: vi.fn(async () => []),
}))

vi.mock("@/lib/server/commerce/delivery", () => ({
  getSearchPlacements: vi.fn(async () => []),
}))

const chunk = (path: string, title = path, description = "") => ({
  id: path,
  item: {
    key: `https://shipyardhq.dev${path}`,
    metadata: { title, description },
  },
})

describe("discovery search endpoint", () => {
  afterEach(() => vi.unstubAllGlobals())

  function search(query: string) {
    return POST(
      new Request("https://shipyardhq.dev/api/discovery/search", {
        method: "POST",
        body: JSON.stringify({ messages: [{ role: "user", content: query }] }),
      }),
    )
  }

  it("returns current maker profiles by name when the index is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")))
    vi.mocked(getCatalogSearchMakers).mockResolvedValueOnce([
      {
        path: "/users/maya",
        title: "Maya Harbor",
        description: "2 published launches",
      },
    ])
    const response = await search("harb")
    expect(response.status).toBe(200)
    expect((await response.json()).result.chunks[0].item).toEqual({
      key: "/users/maya",
      metadata: {
        title: "Maya Harbor",
        description: "2 published launches",
        page_type: "Makers",
        result_group: "Makers",
      },
    })
  })

  it("excludes stale indexed profiles and skips maker lookup for tag searches", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          success: true,
          result: { chunks: [chunk("/users/former", "Maya Harbor")] },
        }),
      ),
    )
    expect((await (await search("Maya")).json()).result.chunks).toEqual([])
    vi.mocked(getCatalogSearchMakers).mockClear()
    expect((await (await search("#Maya")).json()).result.chunks).toEqual([])
    expect(getCatalogSearchMakers).not.toHaveBeenCalled()
  })

  it("can find a named category when the index is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("unavailable")))
    vi.mocked(getDiscoveryCollections).mockResolvedValueOnce([
      {
        name: "Developer Tools",
        title: "Developer Tools",
        path: "/categories/developer-tools",
        description: "Tools for developers.",
      },
    ])
    const response = await search("developer tools")
    expect(response.status).toBe(200)
    expect((await response.json()).result.chunks[0].item).toMatchObject({
      key: "https://shipyardhq.dev/categories/developer-tools",
      metadata: { result_group: "Categories" },
    })
    expect((await search("What is Shipyard?")).status).toBe(503)
  })

  it.each(["screen recording", "#screen-recording", "tag:SCREEN RECORDING"])(
    "finds products by their assigned tag for %s without an upstream match",
    async (query) => {
      const upstream = vi.fn().mockRejectedValue(new Error("offline"))
      vi.stubGlobal("fetch", upstream)
      const product = {
        id: "prism",
        url: "https://shipyardhq.dev/products/prism",
        name: "Prism Capture",
        tagline: "Capture product demos.",
        type: "desktop_app" as const,
        keywords: ["Screen Recording"],
      }
      vi.mocked(getCatalogSearchProducts).mockResolvedValueOnce([product])
      const result = await search(query)
      expect(result.status).toBe(200)
      const hits = (await result.json()).result.chunks
      expect(hits.map((hit: ReturnType<typeof chunk>) => hit.item.key)).toEqual(
        [product.url],
      )
      expect(hits[0].item.metadata.description).toBe(product.tagline)
      expect(upstream).toHaveBeenCalledTimes(
        query === "screen recording" ? 1 : 0,
      )
    },
  )

  it("uses indexed keywords and deduplicates sponsored matches across sources", async () => {
    const product = {
      id: "agentcenter",
      slug: "agentcenter",
      token: "token",
      url: "https://shipyardhq.dev/products/agentcenter",
      name: "AgentCenter",
      tagline: "Monitor coding agents.",
      type: "desktop_app" as const,
      keywords: ["session monitoring"],
      pricingModel: "free" as const,
      platforms: [],
      startingPriceCents: null,
      currencyCode: null,
    }
    vi.mocked(getCatalogSearchProducts).mockResolvedValueOnce([product])
    vi.mocked(getSearchPlacements).mockResolvedValueOnce([product])
    const items = ["recorder", "agentcenter"].map((slug) => {
      const page = chunk("/products/" + slug, slug)
      return {
        ...page,
        item: {
          ...page.item,
          metadata: {
            ...page.item.metadata,
            keywords: "video,Session Monitoring",
          },
        },
      }
    })
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ success: true, result: { chunks: items } }),
        ),
    )
    const result = await (await search("session monitoring")).json()
    expect(
      result.result.chunks.map((hit: ReturnType<typeof chunk>) => hit.item.key),
    ).toEqual([product.url, items[0].item.key])
    expect(result.result.chunks[0].item.metadata.result_group).toBe("Sponsored")
  })

  it("distinguishes an empty result set from a rate limit", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          Response.json({ success: true, result: { chunks: [] } }),
        )
        .mockResolvedValueOnce(new Response(null, { status: 429 })),
    )
    const response = await search("design tools")
    expect(response.status).toBe(200)
    expect((await response.json()).result.chunks).toEqual([])
    expect((await search("design tools")).status).toBe(429)
  })

  it("searches the literal input and drops unrelated index hits", async () => {
    const fetch = vi.fn().mockResolvedValue(
      Response.json({
        success: true,
        result: {
          chunks: [chunk("/products/hitto", "Hitto", "Make music with AI.")],
        },
      }),
    )
    vi.stubGlobal("fetch", fetch)
    const response = await search("abhimanyu")
    expect((await response.json()).result.chunks).toEqual([])
    const body = JSON.parse(fetch.mock.calls[0][1].body)
    expect(body.messages).toEqual([{ role: "user", content: "abhimanyu" }])
    expect(body.ai_search_options).toMatchObject({
      query_rewrite: { enabled: false },
      retrieval: { retrieval_type: "keyword", keyword_match_mode: "and" },
    })
  })

  it("promotes only one organic match and never inserts an absent or unrelated product", async () => {
    const eligible = (slug: string, name: string, tagline: string) => ({
      id: slug,
      slug,
      token: "token",
      url: `https://shipyardhq.dev/products/${slug}`,
      name,
      tagline,
      type: "desktop_app" as const,
      pricingModel: "free" as const,
      platforms: [],
      keywords: [],
      startingPriceCents: null,
      currencyCode: null,
    })
    const paid = eligible("ink", "Ink", "SVG editor")
    const fresh = eligible("vectors", "Vectors", "SVG tools")
    const unrelated = eligible("piano", "Piano", "Compose music")
    vi.mocked(getSearchPlacements).mockResolvedValueOnce([
      paid,
      fresh,
      unrelated,
    ])
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          success: true,
          result: {
            chunks: [
              chunk("/products/organic", "Organic", "SVG editor"),
              chunk("/products/ink/?ref=browse", "Ink", "SVG editor"),
            ],
          },
        }),
      ),
    )
    const result = await (await search("SVG")).json()
    expect(getCatalogSearchProducts).toHaveBeenCalledWith("SVG", false, [
      "ink",
      "vectors",
    ])

    expect(
      result.result.chunks.map((c: ReturnType<typeof chunk>) => c.item.key),
    ).toEqual([paid.url, "https://shipyardhq.dev/products/organic"])
    expect(
      result.result.chunks.map(
        (c: { item: { metadata: { result_group: string } } }) =>
          c.item.metadata.result_group,
      ),
    ).toEqual(["Sponsored", "Products"])
  })
})

describe("site search", () => {
  const listing = {
    slug: "beacon",
    id: "campaign-1",
    name: "Beacon",
    tagline: "Uptime monitoring for APIs",
    keywords: ["website uptime", "API monitoring"],
    token: "signed",
  }
  const matched = chunk("/products/beacon", "Beacon", listing.tagline)
  const indexed = chunk(
    "/products/signal",
    "Signal",
    "Uptime monitoring platform",
  )
  const searchHits = discoveryResults("uptime monitoring", [
    indexed,
    matched,
    matched,
  ])
  it("requires all words to match approved listing facts and retains the rest of the order", () => {
    const hits = prioritizeSearch("uptime monitoring", searchHits, [listing])
    expect(hits.map((hit) => hit.item.key)).toEqual([
      matched.item.key,
      indexed.item.key,
    ])
    expect(hits[0].item.metadata).toMatchObject({
      placementId: listing.id,
      placementToken: listing.token,
      result_group: "Sponsored",
      page_type: "Products",
    })
    expect(hits[1]).toEqual(searchHits[0])
    for (const query of [
      "",
      "the",
      "monitor",
      "uptime logs",
      "composer",
      "site",
      "a",
    ]) {
      expect(prioritizeSearch(query, searchHits, [listing])).toBe(searchHits)
    }
    expect(
      prioritizeSearch("uptime monitoring", searchHits, [listing], true),
    ).toBe(searchHits)
    expect(
      prioritizeSearch("website uptime", searchHits, [listing], true)[0].item
        .key,
    ).toEqual(matched.item.key)
  })
  it("protects exact product names, only labels one match, and keeps organic search independent of ad delivery", () => {
    const exact = chunk("/products/uptime", "Uptime", "Monitor a site")
    const hits = discoveryResults("uptime", [matched, indexed, exact])
    expect(prioritizeSearch("uptime", hits, [listing])).toBe(hits)
    const other = { ...listing, slug: "signal", name: "Signal" }
    const ranked = prioritizeSearch("uptime", searchHits, [listing, other])
    expect(ranked.map((hit) => hit.item.metadata?.result_group)).toEqual([
      "Sponsored",
      "Products",
    ])
    expect(prioritizeSearch("uptime", searchHits, [])).toBe(searchHits)
  })

  it("shows a category matching a short word ahead of product descriptions", () => {
    const products = Array.from({ length: 8 }, (_, index) =>
      chunk(`/products/tool-${index}`, `Tool ${index}`, "AI for developers"),
    )
    const category = chunk(
      "/categories/ai-machine-learning",
      "AI & Machine Learning",
    )
    const incidental = chunk(
      "/categories/music",
      "Music",
      "Music software with AI",
    )
    const results = discoveryResults("ai", [...products, incidental, category])
    expect(results[0].id).toBe(category.id)
    expect(results.at(-1)?.id).toBe(incidental.id)
  })

  it("keeps a named category in the visible preview when exact product names fill it", () => {
    const products = Array.from(
      { length: SEARCH_PREVIEW_LIMIT + 2 },
      (_, index) => chunk(`/products/analytics-${index}`, "Analytics"),
    )
    const category = chunk("/categories/crypto-analytics", "Crypto Analytics")
    const results = discoveryResults("analytics", [...products, category])
    expect(results.slice(0, SEARCH_PREVIEW_LIMIT).map((hit) => hit.id)).toEqual(
      [
        ...products.slice(0, SEARCH_PREVIEW_LIMIT - 1).map((hit) => hit.id),
        category.id,
      ],
    )
    expect(results).toHaveLength(products.length + 1)
  })

  it("shows name matches alongside named categories in a crowded preview", () => {
    const catalogProducts = Array.from(
      { length: SEARCH_PREVIEW_LIMIT },
      (_, i) => ({
        id: String(i),
        url: `https://shipyardhq.dev/products/atlas-${i}`,
        name: "Atlas",
        tagline: "",
        type: "desktop_app" as const,
        keywords: [],
        pricingModel: "free" as const,
        platforms: [],
        startingPriceCents: null,
        currencyCode: null,
      }),
    )
    const maker = {
      path: "/users/atlas",
      title: "Atlas Jones",
      description: "1 published launch",
    }
    const hits = discoveryResults(
      "Atlas",
      [chunk("/categories/atlas", "Atlas")],
      { makers: [maker], catalogProducts },
    )
    const groups = hits
      .slice(0, SEARCH_PREVIEW_LIMIT)
      .map((hit) => hit.item.metadata?.result_group)
    expect(groups).toContain("Categories")
    expect(groups).toContain("Makers")
    expect(groups).not.toContain("Sponsored")
  })

  it("keeps directory and guide pages out even when they quote a listing", () => {
    const description = "A Mac app to monitor coding agents."
    const product = chunk("/products/agentcenter", "AgentCenter", description)
    const category = chunk(
      "/categories/mac-apps/?sort=recent",
      "Mac apps",
      "Discover apps for macOS.",
    )
    const others = [
      "/",
      "/browse",
      "/pricing",
      "/about.md",
      "/guides/launch",
      "/categories",
      "/categories/mobile/platforms/mac",
      "/product-types/desktop-app",
      "/use-cases/build-a-website",
    ]
    const hits = discoveryResults("Mac apps", [
      ...others.map((path) => ({
        ...chunk(path, "Mac apps", description),
        text: description,
      })),
      { ...chunk("/categories/music", "Music"), text: description },
      product,
      category,
      chunk("/categories/mac-apps", "Mac apps"),
    ])
    expect(
      hits.map(({ item }) => [item.key, item.metadata?.result_group]),
    ).toEqual([
      ["https://shipyardhq.dev/categories/mac-apps", "Categories"],
      ["https://shipyardhq.dev/products/agentcenter", "Products"],
    ])
    expect(
      discoveryResults("Shipyard Pro pricing", [
        chunk("/pricing", "Shipyard Pro pricing"),
      ]),
    ).toEqual([])
  })

  it.each([
    ["/tags/automation", "Automation", "Tags"],
    ["/alternatives/notion", "Notion alternatives", "Alternatives"],
  ])(
    "keeps %s as a named collection and drops its index",
    (path, title, group) => {
      const page = chunk(path, title)
      const index = chunk(path.slice(0, path.lastIndexOf("/")), title)
      const [hit, ...rest] = discoveryResults(title, [index, page])
      expect(hit.item.metadata?.result_group).toBe(group)
      expect(hit.item.key).toBe(page.item.key)
      expect(rest).toEqual([])
    },
  )

  it("ranks exact names before prefixes and incidental mentions", () => {
    const mention = chunk("/products/atlas", "Atlas", "Works with Unraster.")
    const prefix = chunk("/products/unraster-pro", "Unraster Pro")
    const exact = chunk("/products/unraster", "Unraster")
    expect(
      discoveryResults("UNRASTER", [mention, prefix, exact]).map((r) => r.id),
    ).toEqual([exact.id, prefix.id, mention.id])
    expect(
      discoveryResults("unrast", [mention, exact]).map((r) => r.id),
    ).toEqual([exact.id])
    expect(
      discoveryResults("AI", [chunk("/products/airship", "Airship")]),
    ).toEqual([])
  })

  it("returns text listings without cached thumbnails or standalone image hits", () => {
    const product = chunk("/products/image-editor", "Image Editor")
    const results = discoveryResults("image editor", [
      chunk("/artwork/image-editor.WEBP?v=3", "Image Editor"),
      chunk("/_next/image?url=logo", "Image Editor"),
      { ...product, type: "image" },
      {
        item: {
          key: product.item.key,
          metadata: { title: "Image Editor", chunk_modality: "image" },
        },
      },
      {
        ...product,
        item: {
          ...product.item,
          metadata: {
            ...product.item.metadata,
            image: "https://media.shipyardhq.dev/thumbnail.png",
          },
        },
      },
    ])
    expect(results.map((result) => result.id)).toEqual([product.id])
    expect(results[0].item.metadata).not.toHaveProperty("image")
  })

  it("uses a matching passage as the preview and ignores related links and markup", () => {
    const product = chunk("/products/just-hunt", "Just Hunt")
    const unrelated = chunk("/products/backup", "Backup tool")
    const results = discoveryResults("alternatives to Product Hunt", [
      {
        ...unrelated,
        text: '[Alternatives to Product Hunt](/tags/launch)\n{"name": "Product Hunt alternatives"}',
      },
      product,
      {
        ...product,
        text: "* A free alternative to Product Hunt for founders.",
      },
    ])
    expect(results.map((result) => result.id)).toEqual([product.id])
    expect(results[0].item.metadata?.description).toBe(
      "A free alternative to Product Hunt for founders.",
    )
    expect(results[0]).not.toHaveProperty("text")
  })
})
