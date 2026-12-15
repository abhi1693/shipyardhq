import prisma from "@/lib/prisma"
import { getMemberTrafficPeriod } from "./reportingWindow"

const dayLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

// Only compare periods on the individual listing. The overview needs one
// daily total across the member's products, regardless of portfolio size.
export async function getProductTrafficSummary(
  scope: { userId: string } | { productId: string; publishedAt?: Date | null },
) {
  const period = await getMemberTrafficPeriod(
    "productId" in scope
      ? { compare: true, publishedAt: scope.publishedAt }
      : {},
  )
  if (!period) return { points: [], views: 0, visitors: 0, change: 0 }
  const range = period.current
  const start = period.previous?.start ?? range.start

  const rows = await prisma.productTrafficDaily.groupBy({
    by: ["date"],
    where: {
      ...("productId" in scope
        ? { productId: scope.productId }
        : { product: { userId: scope.userId } }),
      source: "cloudflare",
      date: { gte: start, lte: range.end },
    },
    _sum: { pageViews: true, uniqueVisitors: true },
  })

  const totals = new Map(rows.map(({ date, _sum }) => [date.getTime(), _sum]))
  const points = Array.from({ length: range.days }, (_, index) => {
    const day = new Date(range.start)
    day.setUTCDate(day.getUTCDate() + index)
    const total = totals.get(day.getTime())
    return {
      date: day.toISOString().slice(0, 10),
      label: dayLabel.format(day),
      views: total?.pageViews ?? 0,
      uniqueVisitors: total?.uniqueVisitors ?? 0,
    }
  })
  const views = points.reduce((sum, point) => sum + point.views, 0)
  const visitors = points.reduce((sum, point) => sum + point.uniqueVisitors, 0)
  const previousViews = rows.reduce(
    (sum, { date, _sum }) =>
      date < range.start ? sum + (_sum.pageViews ?? 0) : sum,
    0,
  )
  return {
    points,
    views,
    visitors,
    change: previousViews
      ? Math.round(((views - previousViews) / previousViews) * 1000) / 10
      : 0,
  }
}
