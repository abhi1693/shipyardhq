import { describe, expect, it, vi } from "vitest"
import { getMemberTrafficOverview } from "@/actions/member/overview/actions"
import { getProductTrafficSummary } from "@/lib/server/analytics/productTrafficSummary"

const db = vi.hoisted(() => ({
  products: vi.fn(),
  single: vi.fn(),
  count: vi.fn(),
  draft: vi.fn(),
  traffic: vi.fn(),
  clicks: vi.fn(),
}))
vi.mock("@clerk/nextjs/server", () => ({
  auth: { protect: async () => ({ userId: "clerk-id" }) },
}))
vi.mock("@/lib/server/syncUserFromClerk", () => ({
  requireSyncedMember: async () => ({ id: "member-id", firstName: "Sam" }),
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    product: { findFirst: db.single, findMany: db.products, count: db.count },
    productDraft: { findFirst: db.draft },
    $queryRaw: db.traffic,
    productAnalytics: { aggregate: db.clicks },
  },
}))
vi.mock("@/lib/server/analytics/reportingWindow", () => ({
  getMemberTrafficPeriod: async ({ compare }: { compare?: boolean }) => ({
    previous: compare ? { start: new Date("2026-01-30") } : null,
    current: {
      days: 2,
      start: new Date("2026-02-01"),
      end: new Date("2026-02-02"),
    },
  }),
}))

describe("member overview", () => {
  it("shows the latest draft, even if only a website has been added", async () => {
    db.count.mockResolvedValueOnce(0)
    db.draft.mockResolvedValueOnce({
      id: "saved",
      currentStep: "configuration",
      payload: { websiteUrl: "https://app.example.com" },
    })
    expect(await getMemberTrafficOverview()).toMatchObject({
      draft: {
        id: "saved",
        title: "app.example.com",
        currentStep: "configuration",
      },
      count: 0,
      traffic: null,
    })
    expect(db.draft).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "member-id", mode: "member" },
      }),
    )
    expect(db.traffic).not.toHaveBeenCalled()
    expect(db.clicks).not.toHaveBeenCalled()
  })

  it("skips traffic for a single unpublished product", async () => {
    db.count.mockResolvedValueOnce(1)
    db.single.mockResolvedValueOnce({ status: "draft", slug: "unfinished" })
    expect(await getMemberTrafficOverview()).toMatchObject({
      single: { slug: "unfinished" },
      traffic: null,
      trafficUnavailable: false,
    })
    expect(db.traffic).not.toHaveBeenCalled()
    expect(db.products).not.toHaveBeenCalled()
  })
  it("limits recent products but aggregates the full portfolio by UTC day", async () => {
    const products = Array.from({ length: 4 }, (_, i) => ({
      id: String(i),
      slug: "tool-" + i,
    }))
    db.products.mockResolvedValueOnce(products)
    db.count.mockResolvedValueOnce(172)
    db.traffic.mockResolvedValueOnce([
      {
        date: new Date("2026-02-02"),
        pageViews: 9,
        uniqueVisitors: 6,
      },
    ])
    db.clicks.mockResolvedValueOnce({ _sum: { websiteClicks: 23 } })
    const result = await getMemberTrafficOverview()
    expect(db.products).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "member-id" }, take: 4 }),
    )
    expect(db.products.mock.calls[0][0].select).not.toHaveProperty(
      "ProductMedia",
    )
    expect(result.products).toEqual(products)
    expect(result.count).toBe(172)
    const [sql, productScope, start, end] = db.traffic.mock.calls[0]
    expect(sql.join(" ")).toMatch(/GROUP BY date/)
    expect(productScope.sql).toContain(
      'SELECT id FROM "Product" WHERE "userId"=?',
    )
    expect(productScope.values).toEqual(["member-id"])
    expect([start, end]).toEqual([
      new Date("2026-02-01"),
      new Date("2026-02-02"),
    ])
    expect(db.clicks.mock.calls[0][0].where).toEqual({
      product: { userId: "member-id" },
    })
    expect(result.traffic).toMatchObject({
      views: 9,
      visitors: 6,
      clicks: 23,
      points: [
        { date: "2026-02-01", views: 0, uniqueVisitors: 0 },
        { date: "2026-02-02", views: 9, uniqueVisitors: 6 },
      ],
    })
  })
  it("uses the preceding period only for comparison on a single product", async () => {
    db.traffic.mockResolvedValueOnce([
      {
        date: new Date("2026-01-31"),
        pageViews: 8,
        uniqueVisitors: 6,
      },
      {
        date: new Date("2026-02-01"),
        pageViews: 6,
        uniqueVisitors: 5,
      },
    ])
    const result = await getProductTrafficSummary({ productId: "example" })
    const [, productScope, start] = db.traffic.mock.calls[0]
    expect(productScope.values).toEqual(["example"])
    expect(start).toEqual(new Date("2026-01-30"))
    expect(result).toMatchObject({ views: 6, visitors: 5, change: -25 })
    expect(result.points).toHaveLength(2)
  })
})
