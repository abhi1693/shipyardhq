import { isIP } from "node:net"
import {
  getDirectoryVisitorWindow,
  getCompletedAnalyticsWindow,
} from "@/lib/analytics/reportingWindow"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import prisma from "@/lib/prisma"
import { categoryPath, tagPath, TAGS_PATH } from "@/lib/routes"
import { queryCloudflareHttpGroupsWithMetadata } from "@/lib/server/analytics/cloudflareAnalytics"
import {
  chunkArray,
  cloudflareGroupLimit,
  normalizePath,
  type AnalyticsIngestionWindow,
} from "./shared"

const pageHost = new URL(DEFAULT_APP_BASE_URL).hostname
const dayMs = 86_400_000

async function getPathBatches(kind: "tag" | "category") {
  if (kind === "tag") {
    const tags = await prisma.productKeyword.groupBy({
      by: ["slug"],
      where: { productStatus: "published" },
    })
    // A single prefix query covers the directory and all tag paths each day.
    return [[TAGS_PATH, ...tags.map(({ slug }) => tagPath(slug))]]
  }
  const categories = await prisma.category.findMany({
    select: { slug: true },
    orderBy: { slug: "asc" },
  })
  return chunkArray(
    categories.map(({ slug }) => categoryPath(slug)),
    40,
  )
}

export async function syncDirectoryPageTrafficDaily({
  kind,
  window,
  maxRows,
}: {
  kind: "tag" | "category"
  window: AnalyticsIngestionWindow
  maxRows?: number
}) {
  const lastComplete = getCompletedAnalyticsWindow(1).end
  const end = new Date(Math.min(window.end.getTime(), lastComplete.getTime()))
  if (window.start > end) return { stored: 0 }
  const report = getDirectoryVisitorWindow(end)
  const first = Math.min(window.start.getTime(), report.start.getTime())
  const batches = await getPathBatches(kind)
  let stored = 0
  for (const paths of batches) {
    const filter =
      kind === "tag"
        ? { pathPrefix: TAGS_PATH }
        : { pagePaths: paths.flatMap((path) => [path, `${path}/`]) }
    const visitors = new Map(paths.map((path) => [path, new Set<string>()]))
    let measuredDays = 0

    for (let time = first; time <= end.getTime(); time += dayMs) {
      const date = new Date(time)
      const day = date.toISOString().slice(0, 10)
      const inReport = date >= report.start
      const { groups, truncated, windowsQueried } =
        await queryCloudflareHttpGroupsWithMetadata({
          dateRange: { startDate: day, endDate: day },
          htmlPageHost: pageHost,
          // Cloudflare counts the current partial day in its 31-day retention.
          retentionDays: report.days + 1,
          ...filter,
          dimensions: inReport
            ? ["clientRequestPath", "clientIP"]
            : ["clientRequestPath"],
          limit: cloudflareGroupLimit(maxRows),
          limitScope: "per-window",
          splitOnLimit: true,
        })
      if (!windowsQueried) continue
      if (truncated)
        throw new Error(`Incomplete directory page traffic for ${day}`)
      if (inReport) measuredDays++

      const totals = new Map(
        paths.map((path) => [path, { pageLoads: 0, visits: 0 }]),
      )
      for (const group of groups) {
        const path = normalizePath(group.dimensions?.clientRequestPath)
        const total = totals.get(path)
        if (!total) continue
        total.pageLoads += group.count
        total.visits += group.sum?.visits ?? 0
        if (inReport) {
          const address = group.dimensions?.clientIP
          if (
            !address ||
            !isIP(address) ||
            address === "0.0.0.0" ||
            address === "::"
          ) {
            throw new Error(`Missing visitor measurement for ${day}`)
          }
          visitors.get(path)!.add(address)
        }
      }

      if (date < window.start || (kind === "tag" && time !== end.getTime()))
        continue
      for (const batch of chunkArray(Array.from(totals), 200)) {
        await prisma.$transaction(
          batch.map(([path, daily]) => {
            const counts =
              time === end.getTime() && measuredDays === report.days
                ? { ...daily, visitors30d: visitors.get(path)!.size }
                : daily
            return prisma.categoryPageTrafficDaily.upsert({
              where: { path_date: { path, date } },
              create: { path, date, ...counts },
              update: counts,
            })
          }),
        )
      }
      stored += totals.size
    }
  }
  return { stored }
}
