import prisma from "@/lib/prisma"
import { hasAnalyticsIngestionCoverage } from "@/lib/server/analytics/ingestion/coverage"
import {
  rankLaunches,
  replaceScores,
} from "@/lib/server/leaderboard/launchScores"
import {
  CURRENT_LEADERBOARD_SNAPSHOT,
  DEFAULT_LEADERBOARD_WEIGHTS,
  LEADERBOARD_SCORING_VERSION,
} from "@/lib/server/leaderboard/scoring"
import { getRedisClient } from "@/lib/server/redis"

const apply = process.argv.includes("--apply")
const day = 86_400_000

// Only replace derived standings. Never run winner processing, grant perks,
// or notify makers for a historical correction.
async function rebuild() {
  const runs = await prisma.leaderboardRun.findMany({
    where: {
      periodEnd: { lte: new Date() },
      OR: [
        { scoringVersion: null },
        { scoringVersion: { lt: LEADERBOARD_SCORING_VERSION } },
      ],
    },
    select: {
      id: true,
      periodStart: true,
      periodEnd: true,
      updatedAt: true,
      _count: { select: { scores: true } },
    },
    orderBy: { periodStart: "asc" },
  })

  let rebuilt = 0
  try {
    for (const { id, periodStart, periodEnd, updatedAt, _count } of runs) {
      const period = [periodStart, periodEnd]
        .map((d) => d.toISOString().slice(0, 10))
        .join(" to ")
      const covered = await hasAnalyticsIngestionCoverage(
        "product_traffic_daily",
        {
          start: periodStart,
          end: new Date(periodEnd.getTime() - day),
        },
      )
      // A period with no launches is definitively empty, even without traffic.
      if (
        !covered &&
        (await prisma.productLaunch.findFirst({
          where: {
            state: "launched",
            launchDate: { gte: periodStart, lt: periodEnd },
          },
          select: { id: true },
        }))
      ) {
        console.info(period, "skipped, traffic incomplete")
        continue
      }

      const rows = await rankLaunches(
        periodStart,
        periodEnd,
        DEFAULT_LEADERBOARD_WEIGHTS,
      )
      if (apply) {
        await prisma.$transaction(async (tx) => {
          // A concurrent refresh must win over a stale backfill.
          await tx.leaderboardRun.update({
            where: { id, updatedAt },
            data: CURRENT_LEADERBOARD_SNAPSHOT,
          })
          await replaceScores(tx, id, rows)
        })
        rebuilt++
      }
      console.info(
        period,
        apply ? "rebuilt" : "preview",
        _count.scores,
        "→",
        rows.length,
      )
    }
  } finally {
    if (rebuilt) {
      const redis = await getRedisClient()
      if (redis) {
        try {
          const { invalidateHistoricalPeriodicLeaderboardCache } =
            await import("@/actions/public/leaderboard/actions")
          await invalidateHistoricalPeriodicLeaderboardCache(
            "rebuilt launch rankings",
          )
        } finally {
          await redis.close()
        }
      }
    }
  }
}

rebuild()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
