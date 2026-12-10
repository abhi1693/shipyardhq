import { connection } from "next/server"
import { getLeaderboardSitemapPaths } from "@/actions/public/leaderboard/actions"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { sitemapResponse, urlsetXml } from "@/lib/sitemap"

export async function GET() {
  await connection()
  const base = resolveSiteUrl()
  const paths = await getLeaderboardSitemapPaths()
  return sitemapResponse(urlsetXml(paths.map((path) => ({ loc: base + path }))))
}
