import { connection } from "next/server"
import { live } from "@/lib/blog/store"
import prisma from "@/lib/prisma"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { sitemapResponse, urlsetXml } from "@/lib/sitemap"

export async function GET() {
  await connection()
  const base = resolveSiteUrl() + "/blog"
  const posts = await prisma.blogPost.findMany({
    where: live,
    select: { id: true, revisedAt: true },
  })
  return sitemapResponse(
    urlsetXml([
      { loc: base },
      ...posts.map((p) => ({ loc: base + "/" + p.id, lastmod: p.revisedAt })),
    ]),
  )
}
