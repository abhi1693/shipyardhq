import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { getDirectoryPageTraffic } from "@/lib/server/analytics/directoryPageTraffic"
import { syncDirectoryPageTrafficDaily } from "@/lib/server/analytics/ingestion/directoryPageTrafficDaily"
import { resolveIngestionWindow } from "@/lib/server/analytics/ingestion/shared"

const { findFirst, upsert, findMany, groupBy, transaction } = vi.hoisted(
  () => ({
    findFirst: vi.fn(),
    upsert: vi.fn(),
    groupBy: vi.fn(),
    findMany: vi.fn(),
    transaction: vi.fn(),
  }),
)
vi.mock("@/lib/prisma", () => ({
  default: {
    category: { findMany },
    productKeyword: { groupBy },
    categoryPageTrafficDaily: { findFirst, upsert },
    $transaction: transaction,
  },
}))
vi.mock("@/lib/cache", async (original) => ({
  ...(await original<typeof import("@/lib/cache")>()),
  applyCache: vi.fn(),
}))

const day = "2026-12-08"
const window = resolveIngestionWindow({ startDate: day, endDate: day })
const fetchMock = vi.fn()

beforeEach(() => {
  vi.useFakeTimers().setSystemTime(new Date("2026-12-09T12:00:00Z"))
  vi.stubEnv("CLOUDFLARE_ZONE_ID", "zone")
  vi.stubEnv("CLOUDFLARE_API_TOKEN", "test")
  vi.stubEnv("CLOUDFLARE_ANALYTICS_RETENTION_DAYS", "8")
  vi.stubGlobal("fetch", fetchMock)
  findMany.mockResolvedValue([{ slug: "analytics" }, { slug: "sales" }])
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

function dayResponse(
  groups: {
    count: number
    dimensions: { clientRequestPath: string; clientIP?: string }
  }[],
) {
  return Response.json({ data: { viewer: { zones: [{ groups }] } } })
}

it("counts a returning address once per category across all 30 completed days and the trailing slash", async () => {
  const returning = {
    count: 10,
    dimensions: {
      clientRequestPath: "/categories/analytics",
      clientIP: "192.0.2.1",
    },
  }
  const second = {
    count: 3,
    dimensions: {
      clientRequestPath: "/categories/analytics/",
      clientIP: "192.0.2.2",
    },
  }
  const alsoVisitedSales = {
    count: 1,
    dimensions: {
      clientRequestPath: "/categories/sales",
      clientIP: "192.0.2.1",
    },
  }
  fetchMock
    .mockImplementationOnce(() =>
      dayResponse([returning, second, alsoVisitedSales]),
    )
    .mockImplementation(() => dayResponse([returning]))
  await syncDirectoryPageTrafficDaily({ kind: "category", window })
  expect(fetchMock).toHaveBeenCalledTimes(30)
  const payload = JSON.parse(fetchMock.mock.calls[0][1].body)
  expect(payload.variables.filter.AND[0].datetime_geq).toBe(
    "2026-11-09T00:00:00.000Z",
  )
  expect(
    JSON.parse(fetchMock.mock.lastCall![1].body).variables.filter.AND[0]
      .datetime_lt,
  ).toBe("2026-12-09T00:00:00.000Z")
  expect(payload.query).toContain("dimensions { clientRequestPath clientIP }")
  expect(payload.variables.filter.AND).toEqual(
    expect.arrayContaining([
      {
        clientRequestHTTPHost: "shipyardhq.dev",
        clientRequestHTTPMethodName: "GET",
        edgeResponseContentTypeName: "html",
        edgeResponseStatus_in: [200, 304],
        requestSource: "eyeball",
        verifiedBotCategory: "",
      },
      {
        OR: [
          "/categories/analytics",
          "/categories/analytics/",
          "/categories/sales",
          "/categories/sales/",
        ].map((clientRequestPath) => ({ clientRequestPath })),
      },
    ]),
  )
  for (const [slug, visitors30d] of [
    ["analytics", 2],
    ["sales", 1],
  ] as const) {
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { path_date: { path: `/categories/${slug}`, date: window.end } },
        update: expect.objectContaining({ visitors30d }),
      }),
    )
  }
  expect(JSON.stringify(upsert.mock.calls)).not.toContain("192.0.2.")
})

it("does not publish a 30-day estimate for partial retention, missing datasets or redacted addresses", async () => {
  fetchMock.mockImplementation(() => dayResponse([]))
  const older = resolveIngestionWindow({
    startDate: "2026-12-07",
    endDate: "2026-12-07",
  })
  await syncDirectoryPageTrafficDaily({ kind: "category", window: older })
  expect(fetchMock).toHaveBeenCalledTimes(29)
  expect(JSON.stringify(upsert.mock.calls)).not.toContain("visitors30d")
  upsert.mockClear()
  fetchMock.mockImplementationOnce(() =>
    Response.json({ data: { viewer: { zones: [] } } }),
  )
  await expect(
    syncDirectoryPageTrafficDaily({ kind: "category", window }),
  ).rejects.toThrow("no zone analytics dataset")
  fetchMock.mockImplementationOnce(() =>
    dayResponse([
      { count: 1, dimensions: { clientRequestPath: "/categories/analytics" } },
    ]),
  )
  await expect(
    syncDirectoryPageTrafficDaily({ kind: "category", window }),
  ).rejects.toThrow("Missing visitor measurement")
  expect(upsert).not.toHaveBeenCalled()
})

it("returns the most recent complete estimate for the exact URL, including a measured zero", async () => {
  findFirst
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ date: window.end, visitors30d: 0 })
    .mockResolvedValueOnce({
      date: new Date("2026-12-07T00:00:00Z"),
      visitors30d: 13,
    })
  expect(await getDirectoryPageTraffic("/categories/analytics")).toBeNull()
  expect(await getDirectoryPageTraffic("/categories/analytics")).toEqual({
    visitors: 0,
    period: expect.stringMatching(/Nov 9.*Dec 8/),
    label: "Last 30 days",
  })
  expect(
    (await getDirectoryPageTraffic("/categories/analytics"))?.label,
  ).toMatch(/Nov 8.*Dec 7/)
  expect(findFirst).toHaveBeenCalledWith(
    expect.objectContaining({
      orderBy: { date: "desc" },
      where: {
        path: "/categories/analytics",
        visitors30d: { not: null },
        date: { gte: new Date("2026-11-09T00:00:00Z"), lte: window.end },
      },
    }),
  )
})

it("counts directory and tag visitors independently, including paths with no traffic", async () => {
  groupBy.mockResolvedValue([{ slug: "launch" }, { slug: "empty" }])
  fetchMock.mockImplementation(() =>
    dayResponse(
      [
        "/tags",
        "/tags/",
        "/tags/launch",
        "/tags/launch/",
        "/tags-other",
        "/tags/launch/nested",
      ].map((clientRequestPath, i) => ({
        count: 1,
        dimensions: {
          clientRequestPath,
          clientIP: i < 2 ? "192.0.2.1" : `192.0.2.${i + 2}`,
        },
      })),
    ),
  )
  expect(await syncDirectoryPageTrafficDaily({ kind: "tag", window })).toEqual({
    stored: 3,
  })
  expect(fetchMock).toHaveBeenCalledTimes(30)
  expect(
    JSON.parse(fetchMock.mock.calls[0][1].body).variables.filter.AND,
  ).toContainEqual({ clientRequestPath_like: "/tags%" })
  for (const [path, expected] of [
    ["/tags", 1],
    ["/tags/launch", 2],
    ["/tags/empty", 0],
  ] as const) {
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { path_date: { path, date: window.end } },
        update: expect.objectContaining({ visitors30d: expected }),
      }),
    )
  }
})
