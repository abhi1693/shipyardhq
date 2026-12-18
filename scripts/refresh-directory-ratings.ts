import { parseArgs } from "node:util"
import {
  lookupDomainRating,
  RatingLookupError,
  ratingVersion,
} from "@/lib/directories/ahrefs"
import { currentRating, isoDate } from "@/lib/directories/catalog"
import prisma from "@/lib/prisma"

async function refresh() {
  const {
    values: { missing, slug, apply, help },
  } = parseArgs({
    options: {
      missing: { type: "boolean" },
      slug: { type: "string" },
      apply: { type: "boolean" },
      help: { type: "boolean" },
    },
  })
  if (help || slug === "") {
    console.info(
      "npm run directories:refresh-dr -- [--slug name] [--missing] [--apply]",
    )
    if (slug === "") process.exitCode = 1
    return
  }
  const rows = await prisma.submissionDirectory.findMany({
    where: slug
      ? { slug, status: { in: ["published", "draft"] } }
      : { status: "published" },
    select: {
      slug: true,
      domain: true,
      ratings: {
        orderBy: { measuredOn: "desc" },
        take: 1,
        select: { measuredOn: true, rating: true, version: true },
      },
    },
    orderBy: { slug: "asc" },
  })
  if (slug && !rows.length) {
    console.error("No published guide or draft with this slug.")
    process.exitCode = 1
    return
  }
  const now = new Date()
  const pending = rows.filter(({ ratings: [latest] }) => {
    if (!latest) return true
    if (missing) return currentRating(latest, now.getTime()).rating === null
    return isoDate(latest.measuredOn) !== isoDate(now)
  })
  console.info(
    pending.length,
    "of",
    rows.length,
    "domains due for a rating lookup",
  )
  if (!apply) {
    for (const row of pending) console.info(row.slug, row.domain)
    console.info(
      "Preview only. Add --apply to contact Ahrefs and save successful results.",
    )
    return
  }
  if (!pending.length) return
  const key = process.env.AHREFS_API_KEY?.trim()
  if (!key) {
    console.error("Set AHREFS_API_KEY before running a refresh.")
    process.exitCode = 1
    return
  }

  for (const { slug: directorySlug, domain } of pending) {
    try {
      const rating = await lookupDomainRating(domain, key)
      const measuredOn = new Date(isoDate(new Date()) + "T00:00:00Z")
      const data = { rating, version: ratingVersion }
      await prisma.submissionDirectoryRating.upsert({
        where: { directorySlug_measuredOn: { directorySlug, measuredOn } },
        create: { directorySlug, measuredOn, ...data },
        update: data,
      })
      console.info("Updated", directorySlug)
    } catch (e) {
      if (!(e instanceof RatingLookupError)) throw e
      process.exitCode = 1
      console.error(directorySlug, e.message, "Previous measurements retained.")
      if (e.stopBatch) break
    }
  }
}
refresh()
  .catch(() => {
    console.error(
      "Rating refresh failed. Check command flags and database connectivity.",
    )
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
