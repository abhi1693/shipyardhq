import { it, expect, vi } from "vitest"
import { getProductTrafficSummary } from "@/lib/server/analytics/productTrafficSummary"

const traffic = vi.hoisted(() => vi.fn())
vi.mock("@/lib/prisma", () => ({ default: { $queryRaw: traffic } }))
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

it("uses the preceding period only for comparison on a single product", async () => {
  traffic.mockResolvedValueOnce([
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
  const [, productScope, start] = traffic.mock.calls[0]
  expect(productScope).toBe("example")
  expect(start).toEqual(new Date("2026-01-30"))
  expect(result).toMatchObject({ views: 6, visitors: 5, change: -25 })
  expect(result.points).toHaveLength(2)
})
