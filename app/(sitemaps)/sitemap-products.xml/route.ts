import { connection } from "next/server"
import { getProductSitemapStats } from "@/lib/server/sitemap-data"
import { resolveSiteUrl } from "@/lib/siteConfig"
import {
  getSitemapShardEntries,
  sitemapIndexXml,
  sitemapResponse,
} from "@/lib/sitemap"

export async function GET() {
  await connection()
  const base = resolveSiteUrl()

  const { total, lastUpdated } = await getProductSitemapStats()

  return sitemapResponse(
    sitemapIndexXml(
      getSitemapShardEntries({
        base,
        route: "sitemap-products",
        total,
        lastmod: lastUpdated,
      }),
    ),
  )
}
