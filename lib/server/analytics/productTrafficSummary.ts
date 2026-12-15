import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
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

  // Materialize only this member’s product IDs once. A join can scan every
  // listing’s daily traffic for the month even for a small portfolio.
  const products =
    "productId" in scope
      ? Prisma.sql`= ${scope.productId}`
      : Prisma.sql`= ANY(ARRAY(SELECT id FROM "Product" WHERE "userId"=${scope.userId}))`
  const rows = await prisma.$queryRaw<
    { date: Date; pageViews: number; uniqueVisitors: number }[]
  >`
    SELECT date, SUM("pageViews")::float8 AS "pageViews",
      SUM("uniqueVisitors")::float8 AS "uniqueVisitors"
    FROM "ProductTrafficDaily"
    WHERE "productId" ${products}
      AND source='cloudflare' AND date BETWEEN ${start} AND ${range.end}
    GROUP BY date`
  const totals = new Map(rows.map((row) => [row.date.getTime(), row]))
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
    (sum, { date, pageViews }) => (date < range.start ? sum + pageViews : sum),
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
