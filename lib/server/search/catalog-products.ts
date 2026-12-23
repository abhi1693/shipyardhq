import prisma from "@/lib/prisma"
import {
  buildPublicDiscoveryProductWhere,
  productTagMatch,
} from "@/lib/products/public-discovery"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import { productPath } from "@/lib/routes"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { discoveryResults } from "./discovery-results"
import { searchDiscoveryIndex } from "./discovery-search"

export async function getIndexedProductSlugs(query: string) {
  "use cache"
  applyCache([TAGS.products], DEFAULT_TTL.medium)
  try {
    const response = await searchDiscoveryIndex(
      [{ role: "user", content: query }],
      "keyword",
      AbortSignal.timeout(1500),
    )
    if (!response.ok) return []
    const data = await response.json()
    if (!data.success || !Array.isArray(data.result?.chunks)) return []
    return discoveryResults(query, data.result.chunks).flatMap(({ item }) => {
      const match = /^\/products\/([^/]+)$/.exec(new URL(item.key).pathname)
      return match ? [match[1]] : []
    })
  } catch {
    // Browse still searches the local catalog when the index is unavailable.
    return []
  }
}

export async function getCatalogSearchProducts(
  text: string,
  tagsOnly: boolean,
  placementSlugs: string[] = [],
) {
  if (!text || text.length > 120) return []
  const find = (prefix: boolean, slugs?: string[]) => {
    const filters = [productTagMatch(text, prefix)]
    if (!tagsOnly) {
      const literal = text.replace(/[\\%_]/g, "\\$&")
      filters.push(
        {
          name: {
            mode: "insensitive",
            ...(prefix ? { startsWith: literal } : { equals: literal }),
          },
        },
        { slug: text.toLowerCase() },
      )
    }
    return prisma.product.findMany({
      where: buildPublicDiscoveryProductWhere({
        OR: filters,
        ...(slugs ? { AND: [{ slug: { in: slugs } }] } : {}),
      }),
      select: {
        id: true,
        slug: true,
        name: true,
        tagline: true,
        keywords: true,
        type: true,
      },
      orderBy: [{ publishedAt: "desc" }, { slug: "asc" }],
      take: slugs?.length ?? 24,
    })
  }
  const exact = await find(false)
  const prefix = !exact.length && text.length >= 3
  const matches = prefix ? await find(true) : exact
  // A preview limit must not hide matching campaigns. Reapply the same
  // catalog constraints, never insert a product based on campaign copy alone.
  if (matches.length === 24 && placementSlugs.length) {
    const seen = new Set(matches.map((item) => item.slug))
    const remaining = placementSlugs.filter((slug) => !seen.has(slug))
    if (remaining.length) matches.push(...(await find(prefix, remaining)))
  }
  return matches.map(({ slug, ...product }) => ({
    ...product,
    url: new URL(productPath(slug), DEFAULT_APP_BASE_URL).href,
  }))
}
