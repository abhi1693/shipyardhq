import { connection, type NextRequest } from "next/server"
import { userPath } from "@/lib/routes"
import {
  getMakerSitemapCount,
  getMakerSitemapChunk,
} from "@/lib/server/sitemap-data"
import { resolveSiteUrl } from "@/lib/siteConfig"
import {
  parseSitemapShardIndex,
  isSitemapShardOutOfRange,
  sitemapResponse,
  urlsetXml,
  SITEMAP_CHUNK_SIZE,
} from "@/lib/sitemap"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ index: string }> },
) {
  await connection()
  const page = parseSitemapShardIndex((await params).index)
  if (
    page === null ||
    isSitemapShardOutOfRange(page, await getMakerSitemapCount())
  ) {
    return new Response("Sitemap shard not found", { status: 404 })
  }
  const makers = await getMakerSitemapChunk(
    (page - 1) * SITEMAP_CHUNK_SIZE,
    SITEMAP_CHUNK_SIZE,
  )
  const base = resolveSiteUrl()
  return sitemapResponse(
    urlsetXml(makers.map(({ id }) => ({ loc: base + userPath(id) }))),
  )
}
