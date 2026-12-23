import { getDiscoveryCollections } from "@/lib/server/search/discovery-collections"
import { searchDiscoveryIndex } from "@/lib/server/search/discovery-search"
import { getSearchPlacements } from "@/lib/server/commerce/delivery"
import {
  discoveryResults,
  prioritizeSearch,
  matchingSearchPlacements,
} from "@/lib/server/search/discovery-results"
import { getCatalogSearchMakers } from "@/lib/server/search/catalog-makers"
import { getCatalogSearchProducts } from "@/lib/server/search/catalog-products"
import { parseDiscoveryQuery } from "@/lib/site-search"

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const input = body?.messages?.[0]?.content
  if (typeof input !== "string" || !input.trim() || input.length > 1000) {
    return Response.json(
      { success: false, error: "Enter a search of up to 1,000 characters." },
      { status: 400 },
    )
  }
  const { text: query, tagsOnly } = parseDiscoveryQuery(input)
  if (!query) return Response.json({ success: true, result: { chunks: [] } })
  const placements = getSearchPlacements()
    .then((rows) => matchingSearchPlacements(query, rows, tagsOnly))
    .catch(() => [])
  const localResults = Promise.all([
    placements
      .then((rows) =>
        getCatalogSearchProducts(
          query,
          tagsOnly,
          rows.map((row) => row.slug),
        ),
      )
      .catch(() => null),
    tagsOnly ? [] : getCatalogSearchMakers(query).catch(() => []),
  ] as const)
  const [response, collections, [catalog, makers]] = await Promise.all([
    tagsOnly
      ? null
      : localResults.then(([products, users]) =>
          searchDiscoveryIndex(
            [{ role: "user", content: query }],
            "keyword",
            AbortSignal.any([
              request.signal,
              AbortSignal.timeout(
                products?.length || users.length ? 1500 : 10000,
              ),
            ]),
          ).catch(() => null),
        ),
    getDiscoveryCollections(query),
    localResults,
  ])
  const data = response?.ok ? await response.json().catch(() => null) : null
  const available = data?.success === true && Array.isArray(data.result?.chunks)
  const indexed = available ? data.result.chunks : []
  const chunks = discoveryResults(query, indexed, {
    makers,
    collections,
    catalogProducts: catalog ?? [],
    tagsOnly,
  })
  const searched = tagsOnly ? catalog !== null : available
  if (!searched && !chunks.length) {
    return Response.json(
      { success: false, error: "Search is temporarily unavailable." },
      { status: response?.status === 429 ? 429 : 503 },
    )
  }
  const candidates = await placements
  const results = prioritizeSearch(query, chunks, candidates, tagsOnly)
  return Response.json(
    { success: true, result: { chunks: results } },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}
