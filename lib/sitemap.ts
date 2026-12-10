import { PUBLIC_CONTENT_CACHE_CONTROL } from "@/lib/public-cache"

export const SITEMAP_CHUNK_SIZE = 50000

type SitemapDate = Date | string

export type SitemapIndexEntry = {
  loc: string
  lastmod?: SitemapDate | null
}

export type SitemapChangeFrequency =
  "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never"

export type SitemapUrlEntry = {
  loc: string
  lastmod?: SitemapDate | null
  changefreq?: SitemapChangeFrequency
  priority?: string | number | null
}

export function escapeXml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

export function formatSitemapDate(value?: SitemapDate | null) {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }
  return value
}

export function getSitemapShardCount(total: number) {
  if (!Number.isFinite(total) || total <= 0) return 0
  return Math.ceil(total / SITEMAP_CHUNK_SIZE)
}

export function getSitemapShardEntries({
  base,
  route,
  total,
  lastmod,
}: {
  base: string
  route: string
  total: number
  lastmod?: SitemapDate | null
}): SitemapIndexEntry[] {
  const normalizedBase = base.replace(/\/+$/, "")
  const normalizedRoute = route.replace(/^\/+|\/+$/g, "")

  const count = getSitemapShardCount(total)
  return Array.from({ length: count }, (_, index) => ({
    loc: `${normalizedBase}/${normalizedRoute}-${index + 1}.xml`,
    lastmod: count === 1 ? lastmod : undefined,
  }))
}

export function parseSitemapShardIndex(value: string) {
  const page = Number(value)
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    (page - 1) * SITEMAP_CHUNK_SIZE > 2_147_483_647
  )
    return null
  return page
}

export function isSitemapShardOutOfRange(page: number, total: number) {
  if (total <= 0) return true
  return (page - 1) * SITEMAP_CHUNK_SIZE >= total
}

export function sitemapChangefreqForAge(days: number): SitemapChangeFrequency {
  if (days <= 7) return "daily"
  if (days <= 60) return "weekly"
  return "monthly"
}

export function sitemapResponse(body: string, init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  headers.set("Content-Type", "application/xml; charset=utf-8")
  headers.set("Cache-Control", PUBLIC_CONTENT_CACHE_CONTROL)

  return new Response(body, {
    ...init,
    headers,
  })
}

export function sitemapIndexXml(entries: readonly SitemapIndexEntry[]) {
  const sitemaps = entries
    .map((entry) => {
      const lastmod = formatSitemapDate(entry.lastmod)
      return [
        "      <sitemap>",
        `        <loc>${escapeXml(entry.loc)}</loc>`,
        lastmod ? `        <lastmod>${escapeXml(lastmod)}</lastmod>` : null,
        "      </sitemap>",
      ]
        .filter(Boolean)
        .join("\n")
    })
    .join("\n")

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    sitemaps,
    "</sitemapindex>",
  ]
    .filter(Boolean)
    .join("\n")
}

export function urlsetXml(entries: readonly SitemapUrlEntry[]) {
  const urls = entries
    .map((entry) => {
      const lastmod = formatSitemapDate(entry.lastmod)
      const priority =
        entry.priority === null || entry.priority === undefined
          ? null
          : String(entry.priority)

      return [
        "      <url>",
        `        <loc>${escapeXml(entry.loc)}</loc>`,
        lastmod ? `        <lastmod>${escapeXml(lastmod)}</lastmod>` : null,
        entry.changefreq
          ? `        <changefreq>${escapeXml(entry.changefreq)}</changefreq>`
          : null,
        priority ? `        <priority>${escapeXml(priority)}</priority>` : null,
        "      </url>",
      ]
        .filter(Boolean)
        .join("\n")
    })
    .join("\n")

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    "</urlset>",
  ]
    .filter(Boolean)
    .join("\n")
}
