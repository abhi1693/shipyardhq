import { describe, expect, it, vi } from "vitest"
import type { PrismaClient } from "@/lib/vendor/prisma/client"
import { CURRENT_LEADERBOARD_SNAPSHOT } from "@/lib/server/leaderboard/scoring"
import { seedLeaderboardShowcase } from "@/prisma/seed.leaderboard"

vi.mock("@/lib/prisma", () => ({ default: {} }))
vi.mock("@/lib/server/redis", () => ({ getRedisClient: async () => null }))

describe("leaderboard seed snapshots", () => {
  it("scores only launched dates, keeps the best date, and leaves unrelated legacy runs unverified", async () => {
    const now = new Date("2026-12-10T17:00:00Z")
    const product = {
      id: "p",
      slug: "listing",
      categoryId: "tools",
      status: "published",
      launches: ["2026-12-07", "2026-12-08"].map((date) => ({
        launchDate: new Date(date),
      })),
    }
    const findMany = vi.fn().mockResolvedValue([product])
    const update = vi.fn()
    const createMany = vi.fn()
    const tx = {
      leaderboardRun: {
        upsert: vi.fn(({ create }) => {
          const start = create.periodStart.toISOString().slice(0, 10)
          const days = (+create.periodEnd - +create.periodStart) / 86_400_000
          return { id: start + "/" + days, scoringVersion: null }
        }),
        update,
      },
      productLeaderboardScore: {
        deleteMany: vi.fn(),
        createMany,
        findFirst: vi.fn(({ where }) =>
          where.runId === "2026-12-07/7" ? { id: "other" } : null,
        ),
      },
      $executeRaw: vi.fn(),
    }
    const prisma = {
      product: { findMany },
      productCategory: { createMany: vi.fn() },
      $transaction: (fn: (client: typeof tx) => unknown) => fn(tx),
    } as unknown as PrismaClient
    const traffic = vi.fn((_: string, date: Date) => ({
      browserVisits: date.getUTCDate(),
      browserRequests: date.getUTCDate() * 2,
    }))
    await seedLeaderboardShowcase(prisma, ["listing"], now, traffic)
    expect(findMany.mock.calls[0][0].select.launches.where).toMatchObject({
      state: "launched",
      launchDate: { lt: new Date("2026-12-10") },
    })
    expect(
      new Set(traffic.mock.calls.map(([, date]) => date.getUTCDate())),
    ).toEqual(new Set([7, 8]))
    const entries = createMany.mock.calls.flatMap(([{ data }]) => data)
    expect(entries).toHaveLength(4)
    expect(entries).toContainEqual(
      expect.objectContaining({
        runId: "2026-12-07/7",
        views: 16,
        uniqueVisitors: 8,
      }),
    )
    expect(entries).toContainEqual(
      expect.objectContaining({
        runId: "2026-12-01/31",
        views: 16,
        uniqueVisitors: 8,
      }),
    )
    expect(update).not.toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "2026-12-07/7" } }),
    )
    expect(update).toHaveBeenCalledWith({
      where: { id: "2026-12-08/1" },
      data: CURRENT_LEADERBOARD_SNAPSHOT,
    })
  })
})
