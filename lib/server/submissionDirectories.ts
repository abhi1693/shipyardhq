import "server-only"
import { applyCache, TAGS } from "@/lib/cache"
import { currentRating, type Directory } from "@/lib/directories/catalog"
import prisma from "@/lib/prisma"
import { directoryQuery } from "@/lib/directories/database"
import { directoryMediaUrl, mediaKeyPattern } from "@/lib/directories/media"

// Shared by metadata, HTML, Markdown and sitemap. A short revalidation window
// lets standalone CLI edits reach every web replica without a new build.
export async function getSubmissionDirectories(): Promise<Directory[]> {
  "use cache"
  applyCache([TAGS.submissionDirectories])
  const rows = await directoryQuery(
    prisma.submissionDirectory.findMany({
      where: { status: "published" },
      orderBy: { slug: "asc" },
      include: {
        ratings: {
          orderBy: { measuredOn: "desc" },
          take: 12,
          select: { rating: true, version: true, measuredOn: true },
        },
      },
    }),
  )
  const now = Date.now()
  return rows.map((row) => ({
    ...row,
    logo:
      row.logo && mediaKeyPattern.logo.test(row.logo)
        ? directoryMediaUrl(row.logo)
        : null,
    ...currentRating(row.ratings[0], now),
  }))
}
