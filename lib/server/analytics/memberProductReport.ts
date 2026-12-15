import prisma from "@/lib/prisma"
import { productPath } from "@/lib/routes"
import { getMemberTrafficPeriod } from "./reportingWindow"
import { getAnalyticsProvider } from "./store"
import {
  getProductAiCrawlerRows,
  buildProductAiCrawlerAttention,
} from "./productAiCrawlerAttention"
import type { ProductAnalyticsRecord } from "./productAnalytics"

export async function getMemberProductReport(
  product: Pick<ProductAnalyticsRecord, "id" | "slug" | "publishedAt">,
  advanced: boolean,
  days?: string | string[],
) {
  const period = await getMemberTrafficPeriod({
    advanced,
    days,
    compare: true,
    publishedAt: product.publishedAt,
  })
  if (!period || period.pending) return { period, traffic: null }
  const { current, previous } = period
  const path = productPath(product.slug)
  const [traffic, prior, crawlers] = await Promise.all([
    getAnalyticsProvider("cache").getProductTraffic({
      pagePaths: [path, path + "/"],
      dateRange: current,
      includeAdvanced: advanced,
    }),
    previous
      ? prisma.productTrafficDaily.aggregate({
          where: {
            productId: product.id,
            source: "cloudflare",
            date: { gte: previous.start, lte: previous.end },
          },
          _sum: { pageViews: true, uniqueVisitors: true },
        })
      : null,
    advanced
      ? getProductAiCrawlerRows(product.slug, current).catch((error) => {
          console.error("Unable to load crawler activity", {
            productId: product.id,
            error,
          })
          return null
        })
      : null,
  ])
  if (!traffic.timeseries.length) return { period, traffic: null }
  return {
    period,
    traffic,
    previous: prior
      ? {
          views: prior._sum.pageViews ?? 0,
          visits: prior._sum.uniqueVisitors ?? 0,
        }
      : null,
    attention: crawlers
      ? buildProductAiCrawlerAttention({
          rows: crawlers,
          totalProductRequests: traffic.pageViews,
          dateRange: current,
        })
      : null,
  }
}
