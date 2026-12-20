export const SHIPYARD_SEARCH_ORIGIN = "https://search.shipyardhq.dev"
export const SHIPYARD_MCP_URL = `${SHIPYARD_SEARCH_ORIGIN}/mcp`
export const SEARCH_PAGE_TYPE = "page_type"
export const SEARCH_RESULT_GROUP = "result_group"
export const SEARCH_PREVIEW_LIMIT = 6
export const SPONSORED_SEARCH_GROUP = "Sponsored"
export const chatStarters = [
  "Is Shipyard a good place to launch?",
  "Find alternatives to Product Hunt",
  "How can I advertise my product?",
]

export function parseDiscoveryQuery(input: string) {
  const query = input.trim()
  const prefix = /^(?:tags?:\s*|#)/i.exec(query)
  return {
    text: query.slice(prefix?.[0].length ?? 0).trim(),
    tagsOnly: !!prefix,
  }
}

export function isRetiredUseCasePage(url: URL) {
  return (
    /^\/use-cases(?:\/|\.md$|$)/.test(url.pathname) ||
    (url.pathname === "/browse" && url.searchParams.has("useCase"))
  )
}

export function isDiscoveryImagePath(path: string) {
  return (
    path === "/_next/image" ||
    path.startsWith("/cdn-cgi/image/") ||
    /\.(?:avif|bmp|gif|heic|heif|ico|jpe?g|png|svgz?|tiff?|webp)$/i.test(path)
  )
}

const resultTypes = {
  users: { group: "Makers", type: "maker" },
  products: { group: "Products", type: "product" },
  categories: { group: "Categories", type: "category" },
  alternatives: { group: "Alternatives", type: "alternative" },
  tags: { group: "Tags", type: "tag" },
} as const

export type DiscoveryResultType =
  (typeof resultTypes)[keyof typeof resultTypes]["type"]

export function discoveryResultType(path: string) {
  const section = /^\/([^/]+)\/[^/]+\/?$/.exec(path)?.[1]
  return section && Object.hasOwn(resultTypes, section)
    ? resultTypes[section as keyof typeof resultTypes]
    : null
}

export function discoveryPageType(path: string) {
  const result = discoveryResultType(path)
  if (result) return result.group
  if (
    ["/about", "/advertise", "/why-shipyard", "/editorial-policy"].includes(
      path,
    ) ||
    /^\/(guides|blog)(\/|$)/.test(path)
  )
    return "Shipyard guides"
  return "Directory"
}
