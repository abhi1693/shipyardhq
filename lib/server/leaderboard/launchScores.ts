import { weekOf } from "@/lib/homepage/edition"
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
// Traffic is a UTC daily rollup. Votes have exact timestamps. Both stop at
// the Monday boundary even when a recap spans more than one launch week.
async function getLaunchSignals(start: Date, end: Date, productIds?: string[]) {
  if (productIds && !productIds.length) return []
  const caps = LEADERBOARD_DAILY_TRAFFIC_CAPS
  return prisma.$queryRaw<LaunchSignals[]>`
    WITH eligible AS (
      SELECT l."productId",
        greatest(l."launchDate"::timestamp, ${start}::timestamp) AS traffic_start,
        greatest(l."launchedAt", ${start}::timestamp) AS vote_start,
        least(date_trunc('week', l."launchDate"::timestamp) + interval '7 days',
          ${end}::timestamp) AS cutoff
      FROM "ProductLaunch" l JOIN "Product" p ON p.id = l."productId"
      WHERE l.state = 'launched' AND p.status = 'published'
        AND l."launchDate" >= ${weekOf(start)}::date AND l."launchDate" < ${end}::timestamp
        ${productIds ? Prisma.sql`AND l."productId" IN (${Prisma.join(productIds)})` : Prisma.empty}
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
) {
  const signals = await getLaunchSignals(start, end, productIds)
  // Monthly recaps show the strongest appearance once. Paying to re-enter
  // in another week never carries over points or stacks multiple scores.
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
