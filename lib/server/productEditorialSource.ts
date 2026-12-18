import { productPageText } from "@/lib/productWizard/description"
import { fetchPublicResource } from "@/lib/server/public-html"

// Read one linked, first-party overview. Never follow arbitrary links from the model.
export function overviewLink(html: string, base: URL) {
  const links = new Map<number, URL>()
  html = html.replace(
    /<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    " ",
  )
  const priorities = [
    /^features$/,
    /^how-it-works$/,
    /^why-[a-z0-9-]+$/,
    /^overview$/,
    /^about(?:-us)?$/,
    /^llms\.txt$/,
  ]
  for (const match of html.matchAll(
    /<(?:a|link)\b[^>]*?\shref=["']([^"']+)["']/gi,
  )) {
    const url = URL.parse(match[1], base)
    if (
      !url ||
      url.origin !== base.origin ||
      url.username ||
      url.password ||
      url.search ||
      url.pathname === base.pathname
    )
      continue
    const path = url.pathname.replace(/^\/(?:[a-z]{2}\/)?|\/$/g, "")
    const index = priorities.findIndex((pattern) => pattern.test(path))
    if (index >= 0 && !links.has(index)) links.set(index, url)
  }
  return links.get(Math.min(...links.keys()))
}

export async function productOverview(
  html: string,
  base: URL,
  signal: AbortSignal,
) {
  const link = overviewLink(html, base)
  if (!link) return ""
  const text = link.pathname.endsWith("/llms.txt")
  const types = text
    ? ["text/plain", "text/markdown"]
    : ["text/html", "application/xhtml+xml"]
  try {
    const result = await fetchPublicResource(
      link.href,
      types.join(","),
      types,
      AbortSignal.any([signal, AbortSignal.timeout(2500)]),
    )
    if (new URL(result.finalUrl).origin !== base.origin) return ""
    const body = text
      ? result.body.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      : productPageText(result.body)
    return body
      .split("\n")
      .filter((line) => {
        if (
          text &&
          /\b(?:sitemaps?|robots\.txt|llms(?:-full)?\.txt|crawler instructions|pagination)\b/i.test(
            line,
          )
        )
          return false
        // Older Shipyard pages describe retired voting and use-case directories.
        // The flattened comparison table also mixes other platforms' terms with ours.
        if (
          base.hostname === "shipyardhq.dev" &&
          /\b(?:votes?|upvotes?|use[ -]cases?|vary by platform|crawler|sitemaps?|search-ranking|sponsored for Google|SEO promises)\b/i.test(
            line,
          )
        )
          return false
        return true
      })
      .join("\n")
      .slice(0, 3500)
  } catch {
    return ""
  }
}
