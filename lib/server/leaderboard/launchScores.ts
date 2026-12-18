import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import {
  LEADERBOARD_DAILY_TRAFFIC_CAPS,
  scoreLeaderboardMetrics,
  type LeaderboardWeights,
} from "./scoring"

type LaunchSignals = {
  productId: string
  browserRequests: number
  browserVisits: number
  scoredRequests: number
  scoredVisits: number
  upvotes: number
}

// Read only eligible launches, never the whole catalog. The two aggregates
// are independent so a vote cannot multiply traffic rows or vice versa.
// Traffic is a UTC daily rollup. Votes start at activation. Both stop at
// midnight, including when the requested recap spans multiple launches.
async function getLaunchSignals(
  db: Pick<Prisma.TransactionClient, "$queryRaw">,
  start: Date,
  end: Date,
  productIds?: string[],
) {
  if (productIds && !productIds.length) return []
  const caps = LEADERBOARD_DAILY_TRAFFIC_CAPS
  return db.$queryRaw<LaunchSignals[]>`
    WITH eligible AS (
      SELECT l."productId",
        l."launchDate"::timestamp AS traffic_start,
        min(l."launchedAt") AS vote_start,
        l."launchDate" + interval '1 day' AS cutoff
      FROM "ProductLaunch" l JOIN "Product" p ON p.id = l."productId"
      WHERE l.state = 'launched' AND p.status = 'published'
        AND l."launchDate" >= ${start}::date AND l."launchDate" < ${end}::date
        ${productIds ? Prisma.sql`AND l."productId" IN (${Prisma.join(productIds)})` : Prisma.empty}
      GROUP BY l."productId", l."launchDate"
    )
    SELECT e."productId", traffic.*, votes.upvotes FROM eligible e
    CROSS JOIN LATERAL (
      SELECT coalesce(sum(greatest(0, t."browserRequests")), 0)::int AS "browserRequests",
        coalesce(sum(greatest(0, t."browserVisits")), 0)::int AS "browserVisits",
        coalesce(sum(least(${caps.browserRequests}::int, greatest(0, t."browserRequests"))), 0)::int AS "scoredRequests",
        coalesce(sum(least(${caps.browserVisits}::int, greatest(0, t."browserVisits"))), 0)::int AS "scoredVisits"
      FROM "ProductTrafficDaily" t
      WHERE t."productId" = e."productId" AND t.source = 'cloudflare'
        AND t.date >= e.traffic_start AND t.date < e.cutoff
    ) traffic
    CROSS JOIN LATERAL (
      SELECT count(*)::int AS upvotes FROM "ProductUpvote" v
      WHERE v."productId" = e."productId" AND v."createdAt" >= e.vote_start AND v."createdAt" < e.cutoff
    ) votes
    WHERE traffic."scoredRequests" > 0 OR traffic."scoredVisits" > 0 OR votes.upvotes > 0
  `
}

export type LeaderboardScoreRow = {
  productId: string
  browserRequests: number
  browserVisits: number
  upvotes: number
  score: number
  scoreComponents: Record<string, number>
  rank: number
}

function compareScores(a: LeaderboardScoreRow, b: LeaderboardScoreRow) {
  return (
    b.score - a.score ||
    b.upvotes - a.upvotes ||
    b.browserVisits - a.browserVisits ||
    b.browserRequests - a.browserRequests ||
    a.productId.localeCompare(b.productId)
  )
}

export async function rankLaunches(
  start: Date,
  end: Date,
  weights: LeaderboardWeights,
  productIds?: string[],
  db: Pick<Prisma.TransactionClient, "$queryRaw"> = prisma,
) {
  const signals = await getLaunchSignals(db, start, end, productIds)
  return rankLaunchSignals(signals, weights)
}

export function rankLaunchSignals(
  signals: LaunchSignals[],
  weights: LeaderboardWeights,
) {
  // A weekly or monthly recap counts only the strongest launch day.
  const best = new Map<string, LeaderboardScoreRow>()
  for (const {
    productId,
    browserRequests,
    browserVisits,
    scoredRequests,
    scoredVisits,
    upvotes,
  } of signals) {
    const { score, components } = scoreLeaderboardMetrics(
      {
        browserRequests: scoredRequests,
        browserVisits: scoredVisits,
        upvotes,
      },
      weights,
    )
    if (!score) continue
    const row = {
      productId,
      browserRequests,
      browserVisits,
      upvotes,
      score,
      rank: 0,
      scoreComponents: { browserRequests, browserVisits, ...components },
    }
    const previous = best.get(productId)
    if (!previous || compareScores(row, previous) < 0) best.set(productId, row)
  }
  return [...best.values()]
    .sort(compareScores)
    .map((row, index) => ({ ...row, rank: index + 1 }))
}

// Full runs, partial refreshes and refunds use the same ranking tie-breaks.
export async function replaceScores(
  tx: Prisma.TransactionClient,
  runId: string,
  rows: LeaderboardScoreRow[],
  productIds?: string[],
) {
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
}
