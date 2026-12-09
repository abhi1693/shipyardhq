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
import type { PreferredDiscoveryProduct } from "./preferred-products"

type SearchChunk = {
  id?: string
  type?: string
  item: {
    key: string
    metadata?: Record<string, unknown>
  }
}

type ProductPreview = Pick<
  PreferredDiscoveryProduct,
  "id" | "url" | "name" | "tagline" | "type" | "keywords"
>
type CatalogMatches = {
  preferredProducts?: PreferredDiscoveryProduct[]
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
    preferredProducts = [],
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
  const sponsored = new Set(preferredProducts.map((product) => product.url))
  const candidates: (SearchChunk & { text?: string })[] = [
    ...[...catalogProducts, ...preferredProducts].map((product) => ({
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
    if (!pageType) continue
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
            [SEARCH_RESULT_GROUP]: sponsored.has(url.href)
              ? SPONSORED_SEARCH_GROUP
              : pageType,
          },
        },
      },
    })
  }
  const ranked = [...results.values()].sort(
    (a, b) =>
      Number(sponsored.has(b.chunk.item.key)) -
        Number(sponsored.has(a.chunk.item.key)) ||
      a.rank - b.rank ||
      Number(b.namedCategory) - Number(a.namedCategory),
  )
  // The widget truncates before grouping. Keep a named category in the preview
  // even when sponsored products or exact product names fill every slot.
  const categoryIndex = ranked.findIndex((result) => result.namedCategory)
  if (categoryIndex >= SEARCH_PREVIEW_LIMIT) {
    const [category] = ranked.splice(categoryIndex, 1)
    ranked.splice(SEARCH_PREVIEW_LIMIT - 1, 0, category)
  }
  return ranked.map((result) => result.chunk)
}
