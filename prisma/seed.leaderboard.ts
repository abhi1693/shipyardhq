import type { PrismaClient } from "@/lib/vendor/prisma/client"
import {
  capDailyLeaderboardTraffic,
  CURRENT_LEADERBOARD_SNAPSHOT,
  DEFAULT_LEADERBOARD_WEIGHTS,
  LEADERBOARD_SCORING_VERSION,
} from "../lib/server/leaderboard/scoring"

import {
  rankLaunchSignals,
  replaceScores,
} from "../lib/server/leaderboard/launchScores"

const DAY = 86_400_000

type DailyTraffic = { browserRequests: number; browserVisits: number }

export async function seedLeaderboardShowcase(
  prisma: PrismaClient,
  slugs: string[],
  now: Date,
  trafficForDay: (slug: string, day: Date) => DailyTraffic,
) {
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  )
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY
  const month = (offset: number) =>
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1)
  const periods = [
    ...Array.from({ length: 7 }, (_, i) => [
      today - i * DAY,
      today + (1 - i) * DAY,
    ]),
    [monday, monday + 7 * DAY],
    [monday - 7 * DAY, monday],
    [month(0), month(1)],
    [month(-1), month(0)],
  ]
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    select: {
      id: true,
      slug: true,
      categoryId: true,
      status: true,
      launches: {
        where: {
          state: "launched",
          launchDate: { gte: new Date(month(-1)), lt: new Date(today) },
        },
        select: { launchDate: true },
      },
    },
  })
  const productIds = products.map((p) => p.id)
  if (!productIds.length) return
  await prisma.productCategory.createMany({
    data: products.map((p) => ({ productId: p.id, categoryId: p.categoryId })),
    skipDuplicates: true,
  })

  for (const [start, end] of periods) {
    const periodStart = new Date(start)
    const periodEnd = new Date(end)
    const signals = products.flatMap((product) => {
      if (product.status !== "published") return []
      return product.launches.flatMap(({ launchDate }) => {
        if (launchDate < periodStart || launchDate >= periodEnd) return []
        const traffic = trafficForDay(product.slug, launchDate)
        const capped = capDailyLeaderboardTraffic(traffic)
        return [
          {
            productId: product.id,
            ...traffic,
            scoredRequests: capped.browserRequests,
            scoredVisits: capped.browserVisits,
            upvotes: 0,
          },
        ]
      })
    })
    const scores = rankLaunchSignals(signals, DEFAULT_LEADERBOARD_WEIGHTS)
    await prisma.$transaction(async (tx) => {
      const window = { periodStart, periodEnd }
      const run = await tx.leaderboardRun.upsert({
        where: { periodStart_periodEnd: window },
        create: { ...window, ...CURRENT_LEADERBOARD_SNAPSHOT },
        update: { status: "finalized" },
        select: { id: true, scoringVersion: true },
      })
      await replaceScores(tx, run.id, scores, productIds)
      // Never certify unrelated legacy rows in a shared development database.
      if (
        run.scoringVersion !== LEADERBOARD_SCORING_VERSION &&
        !(await tx.productLeaderboardScore.findFirst({
          where: { runId: run.id, productId: { notIn: productIds } },
          select: { id: true },
        }))
      ) {
        await tx.leaderboardRun.update({
          where: { id: run.id },
          data: CURRENT_LEADERBOARD_SNAPSHOT,
        })
      }
    })
  }
  // A previously empty archive can otherwise stay cached for a day after reseeding.
  const { getRedisClient } = await import("../lib/server/redis")
  const redis = await getRedisClient()
  if (redis) {
    try {
      const { invalidateHistoricalPeriodicLeaderboardCache } =
        await import("../actions/public/leaderboard/actions")
      const { invalidateCacheByPrefix } = await import("../lib/server/cache")
      await invalidateHistoricalPeriodicLeaderboardCache("seeded leaderboard")
      await invalidateCacheByPrefix({
        keyPrefix: ["catalog-query", "v1", "public-categories-with-counts"],
      })
    } finally {
      await redis.close()
    }
  }
  console.info(
    `Seeded ${periods.length} daily, weekly, and monthly leaderboard snapshots.`,
  )
}
