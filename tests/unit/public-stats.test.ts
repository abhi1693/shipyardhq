import { expect, it, vi } from "vitest"
import { getLeaderboardStats } from "@/actions/public/leaderboard/actions"

const db = vi.hoisted(() => ({
  product: { count: vi.fn().mockResolvedValue(7) },
  user: { count: vi.fn().mockResolvedValue(3) },
  productAnalytics: { aggregate: vi.fn() },
  productLeaderboardScore: {
    aggregate: vi.fn().mockResolvedValue({ _sum: {}, _max: {} }),
  },
}))
vi.mock("@/lib/prisma", () => ({ default: db }))
vi.mock("@/lib/cache", () => ({
  applyCache: vi.fn(),
  DEFAULT_TTL: {},
  TAGS: {},
}))
vi.mock("@/lib/server/leaderboard/v2", () => ({
  getCurrentLeaderboardWindow: () => ({}),
}))
vi.mock("@/lib/server/analytics/cloudflareAnalytics", () => ({
  CLOUDFLARE_ANALYTICS_MIN_START_DATE: "2026-01-01",
}))
vi.mock("@/lib/server/analytics/store", () => ({
  getAnalyticsProvider: () => ({
    getHomepageTraffic: async () => ({ windowDays: 7, trafficSeries: [] }),
  }),
}))

it("limits public totals to published products and their active builders", async () => {
  db.productAnalytics.aggregate.mockResolvedValueOnce({
    _sum: { websiteClicks: 80, upvotes: 12 },
  })
  expect(await getLeaderboardStats()).toMatchObject({
    totalProducts: 7,
    totalCreators: 3,
    websiteClicks: 80,
    totalUpvotes: 12,
  })
  const published = { AND: [{ status: "published" }] }
  expect(db.product.count).toHaveBeenCalledWith({ where: published })
  expect(db.user.count).toHaveBeenCalledWith({
    where: { status: "active", products: { some: published } },
  })
  expect(db.productAnalytics.aggregate).toHaveBeenCalledWith(
    expect.objectContaining({ where: { product: { is: published } } }),
  )
})

it("distinguishes unavailable engagement from a genuine zero", async () => {
  db.productAnalytics.aggregate
    .mockRejectedValueOnce({ code: "P2022" })
    .mockResolvedValueOnce({ _sum: { websiteClicks: null, upvotes: null } })
  expect(await getLeaderboardStats()).toMatchObject({
    websiteClicks: null,
    totalUpvotes: null,
  })
  expect(await getLeaderboardStats()).toMatchObject({
    websiteClicks: 0,
    totalUpvotes: 0,
  })
})
