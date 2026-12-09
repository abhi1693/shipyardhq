import {
  ANALYTICS_REPORTING_WINDOW_LABEL,
  getAnalyticsReportingWindow,
  getDirectoryVisitorWindow,
} from "@/lib/analytics/reportingWindow"
import prisma from "@/lib/prisma"

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

export async function getDirectoryPageTraffic(path: string) {
  "use cache"
  const { start, end } = getAnalyticsReportingWindow()
  const report = await prisma.categoryPageTrafficDaily.findFirst({
    where: {
      path,
      date: { gte: start, lte: end },
      visitors30d: { not: null },
    },
    select: { date: true, visitors30d: true },
    orderBy: { date: "desc" },
  })
  if (report?.visitors30d == null) return null
  const window = getDirectoryVisitorWindow(report.date)
  const period = dateLabel.formatRange(window.start, window.end)
  return {
    visitors: report.visitors30d,
    period,
    label:
      report.date.getTime() === end.getTime()
        ? ANALYTICS_REPORTING_WINDOW_LABEL
        : period,
  }
}
