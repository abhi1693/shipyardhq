import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => {
  const entries = new Map<string, { value: string; expiresAt?: number }>()
  const get = vi.fn(async (key: string) => {
    const entry = entries.get(key)
    if (entry?.expiresAt !== undefined && entry.expiresAt <= Date.now()) {
      entries.delete(key)
      return null
    }
    return entry?.value ?? null
  })
  const set = vi.fn(
    async (key: string, value: string, options?: { EX: number }) => {
      entries.set(key, {
        value,
        expiresAt: options ? Date.now() + options.EX * 1000 : undefined,
      })
    },
  )
  return {
    entries,
    client: { get, set, isOpen: true },
    findRun: vi.fn(),
    findScores: vi.fn(),
    findArchiveRuns: vi.fn(),
    findLaunchDays: vi.fn(),
    findLaunches: vi.fn(),
    compute: vi.fn(),
  }
})

vi.mock("@/lib/server/redis", () => ({
  getRedisClient: async () => mocks.client,
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    leaderboardRun: {
      findUnique: mocks.findRun,
      findMany: mocks.findArchiveRuns,
    },
    productLeaderboardScore: { findMany: mocks.findScores },
    productLaunch: {
      groupBy: mocks.findLaunchDays,
      findMany: mocks.findLaunches,
    },
  },
}))
vi.mock("@/lib/cache", () => ({
  applyCache: vi.fn(),
  DEFAULT_TTL: { fast: 60, slow: 3600 },
  TAGS: { leaderboard: "leaderboard" },
}))
vi.mock("@/lib/server/leaderboard/v2", () => ({
  computeLeaderboardWindow: mocks.compute,
}))
vi.mock("@/lib/server/analytics/cloudflareAnalytics", () => ({
  CLOUDFLARE_ANALYTICS_MIN_START_DATE: "2026-01-01",
}))
vi.mock("@/lib/server/analytics/store", () => ({}))

import {
  getLeaderboardSitemapPaths,
  getUnrankedWeeklyLaunches,
  getPeriodicLeaderboard,
  invalidateHistoricalPeriodicLeaderboardCache,
} from "@/actions/public/leaderboard/actions"

import { LEADERBOARD_SCORING_VERSION } from "@/lib/server/leaderboard/scoring"

const day = 24 * 60 * 60 * 1000
const startedAt = Date.parse("2026-09-13T12:00:00Z")
const window = {
  period: "day" as const,
  periodStart: new Date("2026-09-12T00:00:00Z"),
  periodEnd: new Date("2026-09-13T00:00:00Z"),
  limit: 100,
}

describe("historical leaderboard cache retention", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(startedAt)
    mocks.entries.clear()
    mocks.findRun.mockResolvedValue({
      id: "run-1",
      updatedAt: new Date(startedAt),
    })
    mocks.compute.mockResolvedValue([])
    mocks.findLaunches.mockResolvedValue([])
    mocks.findScores.mockResolvedValue([])
    mocks.findArchiveRuns.mockResolvedValue([])
    mocks.findLaunchDays.mockResolvedValue([])
  })

  afterEach(() => vi.useRealTimers())

  it("recomputes a closed date without a finalized snapshot under the current rules", async () => {
    mocks.findRun.mockResolvedValueOnce(null)
    await getPeriodicLeaderboard(window)
    expect(mocks.findRun).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "finalized",
          scoringVersion: LEADERBOARD_SCORING_VERSION,
          periodStart_periodEnd: {
            periodStart: window.periodStart,
            periodEnd: window.periodEnd,
          },
        },
      }),
    )
    expect(mocks.findScores).not.toHaveBeenCalled()
    expect(mocks.compute).toHaveBeenCalledOnce()
  })

  it("checks the product launched on the archived date even for current snapshots", async () => {
    await getPeriodicLeaderboard(window)
    expect(
      mocks.findScores.mock.calls[0][0].where.product.is.AND,
    ).toContainEqual({
      launches: {
        some: {
          state: "launched",
          launchDate: { gte: window.periodStart, lt: window.periodEnd },
        },
      },
    })
  })

  it("ignores an unfinished Sunday snapshot after the week closes", async () => {
    mocks.findRun.mockResolvedValueOnce({
      id: "unfinished",
      updatedAt: new Date("2026-09-06T23:10:00Z"),
    })
    const previous = {
      period: "week" as const,
      periodStart: new Date("2026-08-31"),
      periodEnd: new Date("2026-09-07"),
    }
    await getPeriodicLeaderboard(previous)
    expect(mocks.findScores).not.toHaveBeenCalled()
    expect(mocks.compute).toHaveBeenCalledWith(
      expect.objectContaining({ periodEnd: previous.periodEnd }),
    )
  })

  it("shows only live, unranked launches from the selected category and week", async () => {
    const current = {
      period: "week" as const,
      periodStart: new Date("2026-09-07"),
      periodEnd: new Date("2026-09-14"),
    }
    mocks.findScores.mockResolvedValueOnce([
      { product: { id: "ranked" }, rank: 1 },
    ])
    const board = await getPeriodicLeaderboard(current)
    mocks.findLaunches.mockResolvedValueOnce([{ product: { id: "fresh" } }])
    expect(await getUnrankedWeeklyLaunches(board, "tools")).toEqual([
      { id: "fresh" },
    ])
    expect(mocks.findLaunches).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 99,
        where: {
          state: "launched",
          launchDate: { gte: current.periodStart, lt: current.periodEnd },
          product: {
            AND: [
              { status: "published" },
              expect.objectContaining({
                id: { notIn: ["ranked"] },
                OR: expect.arrayContaining([
                  { category: { is: { slug: "tools" } } },
                ]),
              }),
            ],
          },
        },
      }),
    )
    vi.setSystemTime(current.periodEnd)
    expect(await getUnrankedWeeklyLaunches(board)).toEqual([])
    expect(mocks.findLaunches).toHaveBeenCalledTimes(1)
  })

  it("advertises only supported calendar windows with ranked public products", async () => {
    mocks.findArchiveRuns.mockResolvedValue(
      [
        ["2026-08-10", "2026-08-11"],
        ["2026-08-10", "2026-08-17"],
        ["2026-08-01", "2026-09-01"],
        ["2026-08-04", "2026-08-11"],
        ["2026-08-02", "2026-09-02"],
        ["2026-08-10T05:00:00Z", "2026-08-11T05:00:00Z"],
      ].map(([start, end]) => ({
        periodStart: new Date(start),
        periodEnd: new Date(end),
      })),
    )
    expect(await getLeaderboardSitemapPaths()).toEqual([
      "/leaderboard/daily/2026/8/10",
      "/leaderboard/weekly/2026/33",
      "/leaderboard/monthly/2026/8",
    ])
    expect(mocks.findArchiveRuns).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "finalized",
          scoringVersion: LEADERBOARD_SCORING_VERSION,
          periodStart: {
            gte: new Date("2026-01-01"),
            lte: new Date("2026-09-13"),
          },
          scores: {
            some: {
              score: { gt: 0 },
              product: { AND: [{ status: "published" }] },
            },
          },
        },
      }),
    )
  })

  it("reuses cached results but reloads after 24 hours without sliding expiry", async () => {
    const first = await getPeriodicLeaderboard(window)
    expect(mocks.findRun).toHaveBeenCalledTimes(1)

    vi.setSystemTime(startedAt + day - 1)
    expect(await getPeriodicLeaderboard(window)).toEqual(first)
    expect(mocks.findRun).toHaveBeenCalledTimes(1)

    vi.setSystemTime(startedAt + day + 1)
    expect(await getPeriodicLeaderboard(window)).toEqual(first)
    expect(mocks.findRun).toHaveBeenCalledTimes(2)
  })

  it("expires invalidated generations while keeping the version marker persistent", async () => {
    await getPeriodicLeaderboard(window)
    const oldKey = [...mocks.entries.keys()][0]

    vi.setSystemTime(startedAt + 60_000)
    const { version } = await invalidateHistoricalPeriodicLeaderboardCache()
    await getPeriodicLeaderboard(window)
    expect(mocks.findRun).toHaveBeenCalledTimes(2)
    const versionKey = [...mocks.entries.keys()].find((key) =>
      key.endsWith(":historical:version"),
    )!
    const newKey = [...mocks.entries.keys()].find((key) =>
      key.includes(`:historical:v4:${version}:`),
    )!

    vi.setSystemTime(startedAt + day + 1)
    expect(await mocks.client.get(oldKey)).toBeNull()
    expect(await mocks.client.get(newKey)).not.toBeNull()

    vi.setSystemTime(startedAt + day + 60_001)
    expect(await mocks.client.get(newKey)).toBeNull()
    expect(await mocks.client.get(versionKey)).toBe(version)
  })
})
