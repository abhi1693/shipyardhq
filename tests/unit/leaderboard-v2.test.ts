import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  createMany: vi.fn(),
  deleteMany: vi.fn(),
  executeRaw: vi.fn(),
  queryRaw: vi.fn(),
  hasAnalyticsIngestionCoverage: vi.fn(),
  leaderboardRunUpdate: vi.fn(),
  leaderboardRunUpsert: vi.fn(),
}))

vi.mock("@/lib/cache", () => ({
  applyCache: vi.fn(),
  DEFAULT_TTL: { fast: 60 },
  TAGS: { leaderboard: "leaderboard", product: (id: string) => id },
}))
vi.mock("@/lib/cache/revalidate", () => ({ revalidateLeaderboard: vi.fn() }))
vi.mock("@/lib/server/analytics/ingestion/coverage", () => ({
  hasAnalyticsIngestionCoverage: mocks.hasAnalyticsIngestionCoverage,
}))

vi.mock("@/lib/prisma", () => {
  const tx = {
    $executeRaw: mocks.executeRaw,
    leaderboardRun: {
      update: mocks.leaderboardRunUpdate,
      upsert: mocks.leaderboardRunUpsert,
    },
    productLeaderboardScore: {
      createMany: mocks.createMany,
      deleteMany: mocks.deleteMany,
    },
  }
  return {
    default: {
      ...tx,
      $queryRaw: mocks.queryRaw,
      $transaction: (fn: (db: typeof tx) => unknown) => fn(tx),
    },
  }
})

import {
  computeLeaderboardWindow,
  generateLeaderboardRun,
  getCurrentLeaderboardWindow,
  refreshLeaderboardForProducts,
} from "@/lib/server/leaderboard/v2"

const week = {
  periodStart: new Date("2026-12-28"),
  periodEnd: new Date("2027-01-04"),
}
const asOf = new Date("2027-01-01T18:45:00Z")
const signals = (productId: string, hits: number) => ({
  productId,
  browserRequests: hits,
  browserVisits: hits,
  scoredRequests: hits,
  scoredVisits: hits,
  upvotes: 0,
})

describe("weekly launch leaderboard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.leaderboardRunUpsert.mockResolvedValue({ id: "run-1", ...week })
    mocks.queryRaw.mockResolvedValue([
      signals("active", 1),
      signals("inactive", 0),
    ])
    mocks.hasAnalyticsIngestionCoverage.mockResolvedValue(true)
  })

  it("switches at midnight UTC on Monday, even across calendar years", () => {
    expect(getCurrentLeaderboardWindow(asOf)).toEqual(week)
    expect(
      getCurrentLeaderboardWindow(new Date("2027-01-03T23:59:59.999Z")),
    ).toEqual(week)
    expect(getCurrentLeaderboardWindow(week.periodEnd).periodStart).toEqual(
      week.periodEnd,
    )
  })

  it("does not persist or rank products with a zero score", async () => {
    await generateLeaderboardRun({ ...week, asOf })
    expect(mocks.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ productId: "active", score: 10, rank: 1 }),
      ],
    })
    expect(mocks.deleteMany).toHaveBeenCalledWith({ where: { runId: "run-1" } })
  })

  it("defers current-day signals to the next completed UTC day and bounds votes and traffic by the launch", async () => {
    const result = await generateLeaderboardRun({ ...week, asOf })
    expect(result.windowEnd).toEqual(new Date("2027-01-01"))
    const [parts, ...args] = mocks.queryRaw.mock.calls[0]
    const sql = parts.join("?")
    expect(sql).toContain(`l.state = 'launched'`)
    expect(sql).toContain(`p.status = 'published'`)
    expect(sql).toContain(
      `date_trunc('week', l."launchDate"::timestamp) + interval '7 days'`,
    )
    expect(sql).toContain(
      'v."createdAt" >= e.vote_start AND v."createdAt" < e.cutoff',
    )
    expect(sql).toContain("t.date >= e.traffic_start AND t.date < e.cutoff")
    expect(args.slice(0, 5)).toEqual([
      week.periodStart,
      week.periodStart,
      result.windowEnd,
      "2026-12-28",
      result.windowEnd,
    ])
  })

  it("leaves the existing leaderboard untouched while traffic is pending", async () => {
    mocks.hasAnalyticsIngestionCoverage.mockResolvedValueOnce(false)
    const result = await generateLeaderboardRun({ ...week, asOf })
    expect(result).toEqual({
      runId: "",
      scores: 0,
      windowEnd: new Date("2027-01-01"),
      deferred: true,
    })
    expect(mocks.leaderboardRunUpsert).not.toHaveBeenCalled()
    expect(mocks.queryRaw).not.toHaveBeenCalled()
  })

  it("never falls back to last week's scores on Monday", async () => {
    expect(
      await computeLeaderboardWindow({ ...week, asOf: week.periodStart }),
    ).toEqual([])
    expect(mocks.queryRaw).not.toHaveBeenCalled()
  })

  it("keeps the best single launch in a monthly recap without adding relaunch points", async () => {
    mocks.queryRaw.mockResolvedValueOnce([
      signals("twice", 2),
      signals("once", 4),
      signals("twice", 3),
    ])
    const result = await computeLeaderboardWindow({
      periodStart: new Date("2026-12-01"),
      periodEnd: new Date("2027-01-01"),
      asOf,
    })
    expect(
      result.map(({ productId, score, rank }) => ({ productId, score, rank })),
    ).toEqual([
      { productId: "once", score: 24, rank: 1 },
      { productId: "twice", score: 20, rank: 2 },
    ])
  })

  it("removes a withdrawn launch during a targeted refresh and closes the rank gap", async () => {
    mocks.queryRaw.mockResolvedValueOnce([])
    await refreshLeaderboardForProducts({
      productIds: ["withdrawn", "withdrawn"],
      now: asOf,
    })
    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: { runId: "run-1", productId: { in: ["withdrawn"] } },
    })
    expect(mocks.createMany).not.toHaveBeenCalled()
    expect(mocks.executeRaw).toHaveBeenCalledOnce()
  })
})
