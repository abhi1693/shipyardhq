import { getAnalyticsReportingWindow } from "@/lib/analytics/reportingWindow"
import prisma from "@/lib/prisma"
import { getAnalyticsIngestionCoveredRange } from "./ingestion/coverage"
import { SITE_ANALYTICS_REPORTING_JOBS } from "./reportingWindow"

export async function getSiteVisitSeries() {
  // Match the public analytics report's reporting period and Total Visits metric.
  const range = await getAnalyticsIngestionCoveredRange(
    SITE_ANALYTICS_REPORTING_JOBS,
    getAnalyticsReportingWindow(),
  )
  if (!range) return []

  const rows = await prisma.siteTrafficDaily.findMany({
    where: { source: "cloudflare", date: { gte: range.start, lte: range.end } },
    select: { date: true, sessions: true },
    orderBy: { date: "asc" },
  })
  return rows.length === range.days ? rows : []
}
