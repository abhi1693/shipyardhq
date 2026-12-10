import { connection } from "next/server"
import { getDirectorySitemapCount } from "@/lib/server/directory-sitemap"
import { getKeywordTagSitemapStats } from "@/actions/public/tags/actions"
import {
  getAlternativeSitemapStats,
  getProductSitemapStats,
  getMakerSitemapCount,
} from "@/lib/server/sitemap-data"
import { resolveSiteUrl } from "@/lib/siteConfig"
import {
  getSitemapShardEntries,
  sitemapIndexXml,
  sitemapResponse,
} from "@/lib/sitemap"

export async function GET() {
  await connection()
  const base = resolveSiteUrl()
  const [products, alternatives, tags, makers, directories] = await Promise.all(
    [
      getProductSitemapStats(),
      getAlternativeSitemapStats(),
      getKeywordTagSitemapStats(),
      getMakerSitemapCount(),
      getDirectorySitemapCount(),
    ],
  )

  return sitemapResponse(
    sitemapIndexXml([
      { loc: `${base}/sitemap-main.xml` },
      { loc: `${base}/sitemap-archives.xml` },
      ...getSitemapShardEntries({
        base,
        route: "sitemap-products",
        total: products.total,
        lastmod: products.lastUpdated,
      }),
      ...getSitemapShardEntries({
        base,
        route: "sitemap-alternatives",
        total: alternatives.total,
        lastmod: alternatives.lastUpdated,
      }),
      ...getSitemapShardEntries({
        base,
        route: "sitemap-tags",
        total: tags.total,
        lastmod: tags.lastUpdated,
      }),
      ...getSitemapShardEntries({
        base,
        route: "sitemap-makers",
        total: makers,
      }),
      ...getSitemapShardEntries({
        base,
        route: "sitemap-directories",
        total: directories,
      }),
      { loc: `${base}/sitemap-tools.xml` },
    ]),
  )
}
