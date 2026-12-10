import { connection } from "next/server"
import { getDirectorySitemapPaths } from "@/lib/server/directory-sitemap"
import {
  parseSitemapShardIndex,
  SITEMAP_CHUNK_SIZE,
  sitemapResponse,
  urlsetXml,
} from "@/lib/sitemap"
import { resolveSiteUrl } from "@/lib/siteConfig"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ index: string }> },
) {
  await connection()
  const page = parseSitemapShardIndex((await params).index)
  if (!page) return new Response("Invalid index", { status: 400 })
  const paths = await getDirectorySitemapPaths(
    (page - 1) * SITEMAP_CHUNK_SIZE,
    SITEMAP_CHUNK_SIZE,
  )
  if (!paths.length)
    return new Response("Sitemap shard not found", { status: 404 })
  const base = resolveSiteUrl()
  return sitemapResponse(urlsetXml(paths.map((path) => ({ loc: base + path }))))
}
