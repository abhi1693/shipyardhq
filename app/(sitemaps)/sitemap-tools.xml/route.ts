import { TOOLS_PATH, toolPath } from "@/lib/routes"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { sitemapResponse, urlsetXml } from "@/lib/sitemap"
import { FREE_SEO_TOOLS } from "@/lib/tools/catalog"

export function GET() {
  const base = resolveSiteUrl()

  return sitemapResponse(
    urlsetXml([
      {
        loc: `${base}${TOOLS_PATH}`,
        changefreq: "weekly",
        priority: 0.8,
      },
      ...FREE_SEO_TOOLS.map((tool) => ({
        loc: `${base}${toolPath(tool.slug)}`,
        changefreq: "monthly" as const,
        priority: 0.7,
      })),
    ]),
  )
}
