import {
  getAlternativeDetail,
  getAlternativeProductsPage,
  getAlternativesWithCounts,
} from "@/actions/public/alternatives/actions"
import {
  getKeywordTagBySlug,
  getKeywordTagSummaries,
} from "@/actions/public/tags/actions"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import {
  alternativePath,
  categoryPath,
  productPath,
  tagPath,
} from "@/lib/routes"
import { getCategories } from "@/lib/server/catalog"
import { chatProductItem, collectionLink } from "./chat-recommendations"
import { discoveryResultType } from "@/lib/site-search"
import { keywordToSlug } from "@/lib/tags"

export type DiscoveryCollection = {
  path: string
  name: string
  title: string
  description: string
}

export async function getDiscoveryCollections(
  query: string,
): Promise<DiscoveryCollection[]> {
  const tagQuery = query
    .trim()
    .replace(/^.*?\btags?\s*(?:for\s+|:\s*)/i, "")
    .replace(/\s+tags?[?!.]*$/i, "")
    .replace(/[?!.]+$/, "")
  const [categories, alternatives, tags, exactTag] = await Promise.all([
    getCategories({
      select: { name: true, slug: true, description: true },
    }).catch(() => []),
    getAlternativesWithCounts().catch(() => []),
    getKeywordTagSummaries().catch(() => []),
    tagQuery && tagQuery.length <= 80
      ? getKeywordTagBySlug(keywordToSlug(tagQuery)).catch(() => null)
      : null,
  ])
  const tagPages = new Map(tags.map((tag) => [tag.slug, tag]))
  if (exactTag) tagPages.set(exactTag.slug, exactTag)
  return [
    ...categories.map(({ slug, name, description }) => ({
      path: categoryPath(slug),
      name,
      title: name,
      description,
    })),
    ...alternatives.map(({ slug, name }) => ({
      path: alternativePath(slug),
      name,
      title: `${name} alternatives`,
      description: `Discover products listed as alternatives to ${name}.`,
    })),
    ...Array.from(tagPages.values(), ({ slug, keyword }) => ({
      path: tagPath(slug),
      name: keyword,
      title: keyword,
      description: `Browse products tagged “${keyword}”.`,
    })),
  ]
}

const collectionIntent = {
  alternative: /\balternatives?\b|\bcompetitors?\b|\breplacements?\b/i,
  category: /\bcategor(?:y|ies)\b/i,
  tag: /\btags?\b|\btagged\b/i,
}
export function asksForCollection(query: string) {
  return Object.values(collectionIntent).some((intent) => intent.test(query))
}

export async function namedAlternativeReply(
  query: string,
  pages: { title: string; url: string; named: boolean }[],
) {
  const subject = query
    .toLowerCase()
    .trim()
    .replace(/[?.!]+$/, "")
    .replace(/^(?:find|list|show)(?: me)?\s+/, "")
    .replace(/^alternatives? to (.+)$/, "$1 alternatives")
  const page = pages.find(
    (entry) =>
      entry.named &&
      entry.title.toLowerCase() === subject &&
      discoveryResultType(new URL(entry.url).pathname)?.type === "alternative",
  )
  if (!page) return
  const slug = new URL(page.url).pathname.split("/").at(-1)!
  const alternative = await getAlternativeDetail(slug).catch(() => null)
  if (!alternative) return collectionLink(page)
  const { items } = await getAlternativeProductsPage({
    alternativeId: alternative.id,
    pageSize: 5,
  }).catch(() => ({ items: [] }))
  return [
    ...items.map((item) =>
      chatProductItem(
        item.name,
        new URL(productPath(item.slug), DEFAULT_APP_BASE_URL).href,
        item.tagline,
        item.sponsored,
      ),
    ),
    collectionLink(page),
  ].join("\n")
}

export function chatCollectionLinks(
  query: string,
  pages: DiscoveryCollection[],
  indexed: URL[],
) {
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
  const phrase = normalize(query)
  const explicit = asksForCollection(query)
  const links = new Map<string, string>()
  for (const page of pages) {
    const kind = discoveryResultType(page.path)?.type
    if (!kind || kind === "product" || kind === "maker") continue
    const name = normalize(page.name)
    if (
      name &&
      (name === phrase ||
        ((!explicit || collectionIntent[kind].test(query)) &&
          ` ${phrase} `.includes(` ${name} `)))
    ) {
      links.set(new URL(page.path, DEFAULT_APP_BASE_URL).href, page.title)
    }
  }
  const named = new Set(links.keys())
  for (const url of indexed) {
    const kind = discoveryResultType(url.pathname)?.type
    if (
      !kind ||
      kind === "product" ||
      kind === "maker" ||
      (explicit && !collectionIntent[kind].test(query))
    )
      continue
    const path = url.pathname.replace(/\/$/, "").replace(/\.md$/, "")
    const href = new URL(path, DEFAULT_APP_BASE_URL).href
    if (links.has(href)) continue
    const page = pages.find((candidate) => candidate.path === path)
    const slug = path.split("/").at(-1)!.replaceAll("-", " ")
    links.set(
      href,
      page?.title ?? (kind === "alternative" ? `${slug} alternatives` : slug),
    )
  }
  return Array.from(links, ([url, title]) => ({
    url,
    title,
    named: named.has(url),
  })).slice(0, 8)
}
