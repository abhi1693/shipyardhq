import { beforeEach, describe, expect, it, vi } from "vitest"
import { getMemberTrafficPeriod } from "@/lib/server/analytics/reportingWindow"
import { getMemberProductReport } from "@/lib/server/analytics/memberProductReport"
import { getCompletedAnalyticsWindow } from "@/lib/analytics/reportingWindow"

const db = vi.hoisted(() => ({
  coverage: vi.fn(),
  traffic: vi.fn(),
  totals: vi.fn(),
  crawlers: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    productTrafficDaily: { aggregate: db.totals },
    siteAiCrawlerEndpointDaily: { findMany: db.crawlers },
  },
}))
vi.mock("@/lib/server/analytics/store", () => ({
  getAnalyticsProvider: () => ({ getProductTraffic: db.traffic }),
}))
vi.mock("@/lib/server/analytics/ingestion/coverage", () => ({
  getAnalyticsIngestionCoveredRange: db.coverage,
}))
vi.mock("@/lib/server/analytics/cloudflareAnalytics", () => ({
  CLOUDFLARE_ANALYTICS_DATASET: "test",
}))

const product = { id: "id", slug: "demo", publishedAt: null }
const today = new Date("2026-07-01T17:00:00Z")
beforeEach(() => {
  vi.clearAllMocks()
  db.coverage.mockResolvedValue(getCompletedAnalyticsWindow(60))
  db.traffic.mockResolvedValue({
    timeseries: [{ pageViews: 12 }],
    pageViews: 12,
  })
  db.totals.mockResolvedValue({ _sum: { pageViews: 5, uniqueVisitors: 3 } })
  db.crawlers.mockResolvedValue([])
})
describe("member report periods", () => {
  it.each(["0", "99", "7x", ["7", "7"], undefined])(
    "rejects invalid or duplicate period values %j",
    async (days) => {
      db.coverage.mockResolvedValue(
        getCompletedAnalyticsWindow(18, new Date("2026-06-28")),
      )
      const period = await getMemberTrafficPeriod({
        days,
        compare: true,
        referenceDate: today,
      })
      expect(period).toMatchObject({
        current: { days: 18, endDate: "2026-06-27" },
        options: [7, 14, 18],
        previous: null,
      })
    },
  )
  it("compares adjacent complete windows only through the last reported day", async () => {
    db.coverage.mockResolvedValue(
      getCompletedAnalyticsWindow(60, new Date("2026-06-28")),
    )
    const period = await getMemberTrafficPeriod({
      days: "7",
      compare: true,
      referenceDate: today,
    })
    expect(period).toMatchObject({
      current: { days: 7, startDate: "2026-06-21", endDate: "2026-06-27" },
      options: [7, 14, 27],
      previous: { startDate: "2026-06-14", endDate: "2026-06-20" },
    })
    expect(
      (
        await getMemberTrafficPeriod({
          days: "7",
          compare: true,
          referenceDate: today,
          publishedAt: new Date("2026-06-15"),
        })
      )?.previous,
    ).toBeNull()
  })
  it("skips all traffic reads if coverage is missing or older than the listing", async () => {
    db.coverage.mockResolvedValueOnce(null)
    expect(await getMemberProductReport(product, true)).toMatchObject({
      period: null,
      traffic: null,
    })
    expect(
      await getMemberProductReport(
        { ...product, publishedAt: new Date() },
        true,
      ),
    ).toMatchObject({ period: { pending: true }, traffic: null })
    expect(db.traffic).not.toHaveBeenCalled()
    expect(db.crawlers).not.toHaveBeenCalled()
    expect(db.totals).not.toHaveBeenCalled()
  })
  it("queries the prior totals without a second report or advanced data", async () => {
    const result = await getMemberProductReport(product, false, "14")
    expect(result).toMatchObject({
      previous: { views: 5, visits: 3 },
      attention: null,
    })
    expect(db.traffic).toHaveBeenCalledTimes(1)
    expect(db.traffic).toHaveBeenCalledWith({
      includeAdvanced: false,
      pagePaths: ["/products/demo", "/products/demo/"],
      dateRange: result.period?.current,
    })
    expect(db.totals).toHaveBeenCalledWith({
      where: {
        productId: product.id,
        source: "cloudflare",
        date: {
          gte: result.period?.previous?.start,
          lte: result.period?.previous?.end,
        },
      },
      _sum: { pageViews: true, uniqueVisitors: true },
    })
    expect(db.crawlers).not.toHaveBeenCalled()
  })
  it("scopes crawler requests to the selected interval and product for advanced access", async () => {
    const result = await getMemberProductReport(product, true, "7")
    expect(result).toMatchObject({
      attention: { totalRequests: 0, activeDays: 0 },
    })
    expect(db.crawlers.mock.calls[0][0].where).toEqual({
      source: "cloudflare",
      endpoint: "/products/demo",
      date: {
        gte: result.period?.current.start,
        lte: result.period?.current.end,
      },
    })
  })
  it("does not report a provider failure as zero views", async () => {
    db.traffic.mockResolvedValue({ timeseries: [] })
    expect((await getMemberProductReport(product, false)).traffic).toBeNull()
  })
})
