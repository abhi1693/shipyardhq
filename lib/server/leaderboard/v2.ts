import prisma from "@/lib/prisma"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  DEFAULT_LEADERBOARD_WEIGHTS,
  type LeaderboardWeights,
} from "@/lib/server/leaderboard/scoring"
import { hasAnalyticsIngestionCoverage } from "@/lib/server/analytics/ingestion/coverage"

import { getPeriodWindow, launchedBetween } from "./windows"
import { rankLaunches, type LeaderboardScoreRow } from "./launchScores"

export type { LeaderboardWeights } from "@/lib/server/leaderboard/scoring"
export type { LeaderboardScoreRow } from "./launchScores"

export async function createLeaderboardRun(input: {
  periodStart: Date
  periodEnd: Date
}): Promise<{ id: string; periodStart: Date; periodEnd: Date }> {
  return prisma.leaderboardRun.upsert({
    where: {
      periodStart_periodEnd: {
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
      },
    },
    create: {
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      status: "pending",
    },
    update: {},
    select: { id: true, periodStart: true, periodEnd: true },
  })
}

export async function generateLeaderboardRun(options: {
  periodStart: Date
  periodEnd: Date
  weights?: LeaderboardWeights
  asOf?: Date
}): Promise<{
  runId: string
  scores: number
  windowEnd: Date
  deferred: boolean
}> {
  const windowEnd = resolveWindowEnd(options.periodEnd, options.asOf)
  if (!(await hasLatestScoringTrafficRollup(options.periodStart, windowEnd))) {
    console.info("[leaderboard] generate run deferred", {
      periodStart: options.periodStart.toISOString(),
      windowEnd: windowEnd.toISOString(),
      reason: "analytics-pending",
    })
    return { runId: "", scores: 0, windowEnd, deferred: true }
  }

  const run = await createLeaderboardRun(options)

  console.info("[leaderboard] generate run start", {
    runId: run.id,
    periodStart: options.periodStart.toISOString(),
    periodEnd: options.periodEnd.toISOString(),
    asOf: options.asOf?.toISOString(),
  })

  const rankedRows = await rankLaunches(
    options.periodStart,
    windowEnd,
    options.weights ?? DEFAULT_LEADERBOARD_WEIGHTS,
  )
  await persistScores(run.id, rankedRows)

  console.info("[leaderboard] generate run complete", {
    runId: run.id,
    rows: rankedRows.length,
    windowEnd: windowEnd.toISOString(),
  })

  return {
    runId: run.id,
    scores: rankedRows.length,
    windowEnd,
    deferred: false,
  }
}

export function getCurrentLeaderboardWindow(now: Date = new Date()): {
  periodStart: Date
  periodEnd: Date
} {
  return getPeriodWindow("week", now)
}

export async function refreshLeaderboardForProducts(options: {
  productIds: string[]
  weights?: LeaderboardWeights
  now?: Date
}) {
  const now = options.now ?? new Date()
  const { periodStart, periodEnd } = getCurrentLeaderboardWindow(now)

  return updateLeaderboardScoresForProducts({
    periodStart,
    periodEnd,
    productIds: options.productIds,
    weights: options.weights,
    asOf: now,
  })
}

export async function getCurrentLeaderboardRun(now: Date = new Date()) {
  const { periodStart, periodEnd } = getCurrentLeaderboardWindow(now)
  return prisma.leaderboardRun.findUnique({
    where: { periodStart_periodEnd: { periodStart, periodEnd } },
    select: { id: true, periodStart: true, periodEnd: true, status: true },
  })
}

export async function getProductRankForCurrentWindow(
  productId: string,
  now: Date = new Date(),
) {
  "use cache"
  applyCache([TAGS.leaderboard, TAGS.product(productId)], DEFAULT_TTL.fast)

  const run = await getCurrentLeaderboardRun(now)
  if (!run) return null

  return prisma.productLeaderboardScore.findUnique({
    where: {
      runId_productId: {
        runId: run.id,
        productId,
      },
      score: { gt: 0 },
      product: {
        status: "published",
        ...launchedBetween(run.periodStart, run.periodEnd),
      },
    },
    select: {
      rank: true,
    },
  })
}

export async function computeLeaderboardWindow(options: {
  periodStart: Date
  periodEnd: Date
  weights?: LeaderboardWeights
  asOf?: Date
  productIds?: string[]
  limit?: number
}): Promise<LeaderboardScoreRow[]> {
  const windowEnd = resolveWindowEnd(options.periodEnd, options.asOf)
  if (!(await hasScoringTrafficCoverage(options.periodStart, windowEnd))) {
    return []
  }

  const ranked = await rankLaunches(
    options.periodStart,
    windowEnd,
    options.weights ?? DEFAULT_LEADERBOARD_WEIGHTS,
    options.productIds?.filter(Boolean),
  )
  return typeof options.limit === "number"
    ? ranked.slice(0, options.limit)
    : ranked
}

export async function updateLeaderboardScoresForProducts(options: {
  periodStart: Date
  periodEnd: Date
  productIds: string[]
  weights?: LeaderboardWeights
  asOf?: Date
}): Promise<{
  runId: string
  updated: number
  windowEnd: Date
  deferred: boolean
}> {
  const productIds = Array.from(new Set(options.productIds)).filter(Boolean)
  if (!productIds.length) {
    return {
      runId: "",
      updated: 0,
      windowEnd: options.periodEnd,
      deferred: false,
    }
  }

  const windowEnd = resolveWindowEnd(options.periodEnd, options.asOf)
  if (!(await hasLatestScoringTrafficRollup(options.periodStart, windowEnd))) {
    return { runId: "", updated: 0, windowEnd, deferred: true }
  }

  const run = await createLeaderboardRun(options)
  const rows = await rankLaunches(
    options.periodStart,
    windowEnd,
    options.weights ?? DEFAULT_LEADERBOARD_WEIGHTS,
    productIds,
  )
  await persistScores(run.id, rows, productIds)

  // Revalidate cached leaderboard payloads to surface score updates.
  try {
    const { revalidateLeaderboard } = await import("@/lib/cache/revalidate")
    revalidateLeaderboard("update")
  } catch (error) {
    console.error("[leaderboard] failed to revalidate leaderboard cache", {
      error,
    })
  }

  return {
    runId: run.id,
    updated: rows.length,
    windowEnd,
    deferred: false,
  }
}

const DAY_MS = 24 * 60 * 60 * 1000

async function hasScoringTrafficCoverage(
  periodStart: Date,
  windowEnd: Date,
): Promise<boolean> {
  if (windowEnd <= periodStart) return false

  return hasAnalyticsIngestionCoverage("product_traffic_daily", {
    start: periodStart,
    end: new Date(windowEnd.getTime() - DAY_MS),
  })
}

async function hasLatestScoringTrafficRollup(
  periodStart: Date,
  windowEnd: Date,
): Promise<boolean> {
  if (windowEnd <= periodStart) return false

  const latestCompletedDay = new Date(windowEnd.getTime() - DAY_MS)
  return hasAnalyticsIngestionCoverage("product_traffic_daily", {
    start: latestCompletedDay,
    end: latestCompletedDay,
  })
}

function resolveWindowEnd(periodEnd: Date, asOf: Date = new Date()): Date {
  // Traffic is stored as completed UTC-day rollups. Keep every scoring signal
  // on that same boundary so current-day upvotes are not scored without the
  // corresponding traffic data.
  const completedDayBoundary = new Date(
    Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), asOf.getUTCDate()),
  )
  return new Date(Math.min(periodEnd.getTime(), completedDayBoundary.getTime()))
}

// Replace one complete run or just the requested products atomically. An
// ineligible product loses its old row even if its new score is zero.
async function persistScores(
  runId: string,
  rows: LeaderboardScoreRow[],
  productIds?: string[],
) {
  await prisma.$transaction(async (tx) => {
    await tx.leaderboardRun.update({
      where: { id: runId },
      data: { status: "processing" },
    })
    await tx.productLeaderboardScore.deleteMany({
      where: { runId, ...(productIds && { productId: { in: productIds } }) },
    })
    if (rows.length) {
      await tx.productLeaderboardScore.createMany({
        data: rows.map((row) => ({
          runId,
          productId: row.productId,
          views: row.browserRequests,
          uniqueVisitors: row.browserVisits,
          upvotes: row.upvotes,
          score: row.score,
          scoreComponents: row.scoreComponents,
          rank: row.rank,
        })),
      })
    }
    if (productIds) {
      await tx.$executeRaw`
        WITH ranked AS (
          SELECT id, row_number() OVER (
            ORDER BY score DESC, upvotes DESC, "uniqueVisitors" DESC, views DESC, "productId" ASC
          ) AS position FROM "ProductLeaderboardScore" WHERE "runId" = ${runId}
        )
        UPDATE "ProductLeaderboardScore" s SET rank = ranked.position
        FROM ranked WHERE s.id = ranked.id AND s.rank IS DISTINCT FROM ranked.position
      `
    }
    await tx.leaderboardRun.update({
      where: { id: runId },
      data: { status: "finalized" },
    })
  })
}
