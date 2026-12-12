import { describe, expect, it, vi } from "vitest"
import { getMemberTrafficOverview } from "@/actions/member/overview/actions"

const db = vi.hoisted(() => ({
  products: vi.fn(),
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
    product: { findMany: db.products },
    productDraft: { findFirst: db.draft, fields: { createdAt: "createdAt" } },
    productAnalytics: { aggregate: db.clicks },
  },
}))
vi.mock("@/lib/server/analytics/reportingWindow", () => ({
  getAvailableProductAnalyticsReportingWindow: async () => ({
    days: 2,
    end: new Date(2026, 1, 2),
    startDate: "2026-02-01",
    endDate: "2026-02-02",
  }),
}))
vi.mock("@/lib/server/analytics/store", () => ({
  getAnalyticsProvider: () => ({ getProductTraffic: db.traffic }),
}))

describe("member overview", () => {
  it("keeps an edited draft available without querying traffic for a new member", async () => {
    db.products.mockResolvedValueOnce([])
    const draft = { id: "saved", currentStep: "assets" }
    db.draft.mockResolvedValueOnce(draft)
    expect(await getMemberTrafficOverview()).toMatchObject({
      draft,
      count: 0,
      traffic: null,
    })
    expect(db.draft).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "member-id",
          mode: "member",
          updatedAt: { gt: "createdAt" },
        },
      }),
    )
    expect(db.traffic).not.toHaveBeenCalled()
    expect(db.clicks).not.toHaveBeenCalled()
  })
  it("shows only recent products but measures all of the member's listings", async () => {
    const products = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      slug: "tool-" + i,
    }))
    db.products.mockResolvedValueOnce(products)
    db.traffic.mockResolvedValueOnce({
      pageViews: 9,
      uniqueVisitors: 6,
      timeseries: [
        { date: new Date(2026, 1, 2), pageViews: 9, uniqueVisitors: 6 },
      ],
    })
    db.clicks.mockResolvedValueOnce({ _sum: { websiteClicks: 23 } })
    const result = await getMemberTrafficOverview()
    expect(db.products).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "member-id" },
        orderBy: { updatedAt: "desc" },
      }),
    )
    expect(result.products).toEqual(products.slice(0, 4))
    expect(result.count).toBe(5)
    expect(db.traffic.mock.calls[0][0].pagePaths).toHaveLength(10)
    expect(result.traffic).toMatchObject({
      clicks: 23,
      views: 9,
      visitors: 6,
      points: [
        { views: 0, uniqueVisitors: 0 },
        { views: 9, uniqueVisitors: 6 },
      ],
    })
  })
})
