import type { DiscoveryCollection } from "./discovery-collections"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import {
  SEARCH_PAGE_TYPE,
  SEARCH_PREVIEW_LIMIT,
  SEARCH_RESULT_GROUP,
  SPONSORED_SEARCH_GROUP,
  discoveryResultType,
} from "@/lib/site-search"
import { discoveryTextPage } from "./discovery-search"
import type { getCatalogSearchProducts } from "./catalog-products"

export type SearchChunk = {
  id?: string
  type?: string
  item: {
    key: string
    metadata?: Record<string, unknown>
  }
}

type ProductPreview = Awaited<
  ReturnType<typeof getCatalogSearchProducts>
>[number]
type CatalogMatches = {
  makers?: { path: string; title: string; description: string }[]
  collections?: DiscoveryCollection[]
  catalogProducts?: ProductPreview[]
  tagsOnly?: boolean
}

function words(value: unknown): string[] {
  if (typeof value !== "string") return []
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .match(/[\p{L}\p{N}]+[+#]*/gu) ?? []
  )
}

function containsTerms(terms: string[], tokens: string[]) {
  return terms.every((term) =>
    tokens.some(
      (token) => token === term || token + "s" === term || term + "s" === token,
    ),
  )
}

function matchPage(
  phrase: string,
  terms: string[],
  slug: string,
  pageType: string,
  metadata: Record<string, unknown> | undefined,
  text: string | undefined,
  tagsOnly: boolean,
) {
  let tagRank: number | undefined
  if (pageType === "Products") {
    const value = metadata?.keywords
    const tags = Array.isArray(value)
      ? value
      : typeof value === "string"
        ? value.split(",")
        : []
    const labels = tags.map((tag) => words(tag).join(" "))
    if (labels.includes(phrase)) tagRank = tagsOnly ? 0 : 1
    else if (
      phrase.length >= 3 &&
      labels.some((tag) => tag.startsWith(phrase) || tag.includes(" " + phrase))
    )
      tagRank = 2
    if (tagsOnly && tagRank === undefined) return
  } else if (tagsOnly && pageType !== "Tags") return
  const titleWords = words(metadata?.title)
  const slugWords = words(slug)
  const names = [titleWords.join(" "), slugWords.join(" ")]
  if (names.includes(phrase)) return { rank: 0 }
  if (phrase.length >= 3 && names.some((name) => name.startsWith(phrase)))
    return { rank: 1 }
  if (tagRank !== undefined) return { rank: tagRank }
  if (tagsOnly) return
  if (
    pageType === "Categories" &&
    containsTerms(terms, [...titleWords, ...slugWords])
  )
    return { rank: 1 }
  if (
    containsTerms(terms, [
      ...titleWords,
      ...slugWords,
      ...words(metadata?.description),
      ...words(pageType),
    ])
  )
    return { rank: 2 }

  // Crawled pages also contain navigation, related-product links and JSON-LD.
  // Only use a passage as a preview when its own prose matches the search.
  for (const line of text?.split("\n") ?? []) {
    const passage = line
      .replace(/^\s*[-*]\s+/, "")
      .replace(/\*\*/g, "")
      .trim()
    if (
      !/^[\p{L}\p{N}]/u.test(passage) ||
      /[[\]{}<>]|https?:\/\//i.test(passage)
    )
      continue
    if (containsTerms(terms, words(passage)))
      return { rank: 3, description: passage }
  }
}

export function discoveryResults(
  query: string,
  chunks: (SearchChunk & { text?: string })[],
  {
    makers = [],
    collections = [],
    catalogProducts = [],
    tagsOnly = false,
  }: CatalogMatches = {},
) {
  const results = new Map<
    string,
    { rank: number; namedCategory: boolean; chunk: SearchChunk }
  >()
  const tokens = words(query.replace(/\s+on shipyard(?:\s?hq)?\s*$/i, ""))
  const phrase = tokens.join(" ")
  if (!phrase) return []
  const keywords = tokens.filter(
    (word) => !/^(a|an|and|for|in|of|on|the|to|with)$/.test(word),
  )
  const terms = keywords.length ? keywords : tokens
  // Only the live directory determines which maker profiles are public.
  if (!tagsOnly) {
    for (const { path, title, description } of makers) {
      const name = words(title)
      const rank =
        name.join(" ") === phrase
          ? 0
          : tokens.every((term) => name.some((word) => word.startsWith(term)))
            ? 1
            : 2
      results.set(path, {
        rank,
        namedCategory: false,
        chunk: {
          id: path,
          item: {
            key: path,
            metadata: {
              title,
              description,
              [SEARCH_PAGE_TYPE]: "Makers",
              [SEARCH_RESULT_GROUP]: "Makers",
            },
          },
        },
      })
    }
  }
  const candidates: (SearchChunk & { text?: string })[] = [
    ...catalogProducts.map((product) => ({
      id: product.id,
      item: {
        key: product.url,
        metadata: {
          title: product.name,
          description: product.tagline,
          keywords: product.keywords,
        },
      },
      text: [product.type?.replaceAll("_", " "), product.tagline]
        .filter(Boolean)
        .join(". "),
    })),
    ...chunks,
    ...collections.map(({ path, title, description }) => ({
      id: path,
      item: {
        key: new URL(path, DEFAULT_APP_BASE_URL).href,
        metadata: { title, description },
      },
    })),
  ]
  for (const chunk of candidates) {
    const url = discoveryTextPage(chunk)
    if (!url) continue
    const pageType = discoveryResultType(url.pathname)?.group
    if (!pageType || pageType === "Makers") continue
    url.pathname = url.pathname.replace(/\/$/, "").replace(/\.md$/, "")
    url.search = ""
    url.hash = ""
    const { text, ...preview } = chunk
    const match = matchPage(
      phrase,
      terms,
      url.pathname.split("/").at(-1) ?? "",
      pageType,
      chunk.item.metadata,
      pageType === "Products" ? text : undefined,
      tagsOnly,
    )
    if (!match || (results.get(url.href)?.rank ?? Infinity) <= match.rank)
      continue
    results.set(url.href, {
      rank: match.rank,
      namedCategory: pageType === "Categories" && match.rank <= 1,
      chunk: {
        ...preview,
        item: {
          ...chunk.item,
          key: url.href,
          metadata: {
            title: chunk.item.metadata?.title,
            description: match.description ?? chunk.item.metadata?.description,
            [SEARCH_PAGE_TYPE]: pageType,
            [SEARCH_RESULT_GROUP]: pageType,
          },
        },
      },
    })
  }
  const ranked = [...results.values()].sort(
    (a, b) =>
      a.rank - b.rank || Number(b.namedCategory) - Number(a.namedCategory),
  )
  // The widget groups after truncating. Reserve room for a matching maker and category.
  const preview = ranked.slice(0, SEARCH_PREVIEW_LIMIT)
  const reserved = [
    ranked.find((result) => result.namedCategory),
    ranked.find(
      (result) =>
        result.chunk.item.metadata?.[SEARCH_PAGE_TYPE] === "Makers" &&
        result.rank <= 1,
    ),
  ]
  for (const result of reserved) {
    if (!result || preview.includes(result)) continue
    const slot = preview.findLastIndex(
      (candidate) => !reserved.includes(candidate),
    )
    if (slot >= 0) preview[slot] = result
  }
  const visible = new Set(preview)
  return [
    ...ranked.filter((result) => visible.has(result)),
    ...ranked.filter((result) => !visible.has(result)),
  ].map((result) => result.chunk)
}

export type SearchPlacement = {
  slug: string
  name: string
  tagline: string
  keywords: string[]
  id: string
  token: string
  endsAt?: number
}

export function productSlug(chunk: SearchChunk) {
  if (chunk.item.metadata?.[SEARCH_PAGE_TYPE] !== "Products") return
  const url = URL.parse(chunk.item.key)
  if (url?.origin === DEFAULT_APP_BASE_URL)
    return /^\/products\/([^/]+)$/.exec(url.pathname)?.[1]
}

// Only promote an existing search result. The indexed passage may contain
// related products, so require an independent match on approved listing data.
export function prioritizeSearch(
  query: string,
  chunks: SearchChunk[],
  eligible: SearchPlacement[],
  tagsOnly = false,
) {
  const match = selectSearchPlacement(
    query,
    chunks.map((chunk) => ({
      slug: productSlug(chunk),
      name: chunk.item.metadata?.title,
    })),
    eligible,
    tagsOnly,
  )
  if (!match) return chunks
  const { index, listing } = match
  const chunk = chunks[index]
  const metadata = {
    ...chunk.item.metadata,
    title: listing.name,
    description: listing.tagline,
    [SEARCH_RESULT_GROUP]: SPONSORED_SEARCH_GROUP,
    placementId: listing.id,
    placementToken: listing.token,
  }
  return [
    { ...chunk, item: { ...chunk.item, metadata } },
    ...chunks.slice(0, index),
    ...chunks.slice(index + 1),
  ]
}

export function matchingSearchPlacements(
  query: string,
  eligible: SearchPlacement[],
  tagsOnly = false,
) {
  if (!eligible.length) return []
  const tokens = words(query.replace(/\s+on shipyard(?:\s?hq)?\s*$/i, ""))
  const terms = tokens.filter(
    (term) => !/^(a|an|and|for|in|of|on|the|to|with)$/.test(term),
  )
  if (!terms.some((term) => term.length >= 2)) return []
  return eligible.filter((listing) => {
    const fields = tagsOnly
      ? listing.keywords
      : [listing.name, listing.slug, listing.tagline, ...listing.keywords]
    return fields.some((field) => containsTerms(terms, words(field)))
  })
}

export function selectSearchPlacement(
  query: string,
  products: { slug?: string; name: unknown }[],
  eligible: SearchPlacement[],
  tagsOnly = false,
) {
  if (!eligible.length || !products.length) return undefined
  const phrase = words(query.replace(/\s+on shipyard(?:\s?hq)?\s*$/i, "")).join(
    " ",
  )
  const matches = matchingSearchPlacements(query, eligible, tagsOnly)
  if (!matches.length) return undefined
  const listings = new Map(matches.map((listing) => [listing.slug, listing]))
  const exact = (value: unknown) => words(value).join(" ") === phrase
  const competingName =
    !tagsOnly &&
    products.find((chunk) => {
      const slug = chunk.slug
      return slug && (exact(slug) || exact(chunk.name))
    })
  for (const [index, chunk] of products.entries()) {
    if (competingName && chunk !== competingName) continue
    const slug = chunk.slug
    const listing = slug && listings.get(slug)
    if (!listing) continue
    return { index, listing }
  }
}
