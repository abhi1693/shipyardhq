import type { PrismaClient } from "@/lib/vendor/prisma/client"
import {
  capDailyLeaderboardTraffic,
  scoreLeaderboardMetrics,
} from "@/lib/server/leaderboard/scoring"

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
      publishedAt: true,
      createdAt: true,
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
    const scores = products.flatMap((product) => {
      const published = product.publishedAt ?? product.createdAt
      if (product.status !== "published" || published > now) return []
      const launchDay = Date.UTC(
        published.getUTCFullYear(),
        published.getUTCMonth(),
        published.getUTCDate(),
      )
      let views = 0
      let uniqueVisitors = 0
      let scoredRequests = 0
      let scoredVisits = 0
      for (
        let day = Math.max(start, launchDay);
        day < end && day <= today;
        day += DAY
      ) {
        const traffic = trafficForDay(product.slug, new Date(day))
        const capped = capDailyLeaderboardTraffic(traffic)
        views += traffic.browserRequests
        uniqueVisitors += traffic.browserVisits
        scoredRequests += capped.browserRequests
        scoredVisits += capped.browserVisits
      }
      const { score, components } = scoreLeaderboardMetrics({
        browserRequests: scoredRequests,
        browserVisits: scoredVisits,
        upvotes: 0,
      })
      return score
        ? [
            {
              productId: product.id,
              views,
              uniqueVisitors,
              score,
              scoreComponents: {
                ...components,
                browserRequests: views,
                browserVisits: uniqueVisitors,
              },
            },
          ]
        : []
    })
    await prisma.$transaction(async (tx) => {
      const window = { periodStart, periodEnd }
      const run = await tx.leaderboardRun.upsert({
        where: { periodStart_periodEnd: window },
        create: { ...window, status: "finalized" },
        update: { status: "finalized" },
        select: { id: true },
      })
      await tx.productLeaderboardScore.deleteMany({
        where: { runId: run.id, productId: { in: productIds } },
      })
      if (scores.length)
        await tx.productLeaderboardScore.createMany({
          data: scores.map((row) => ({ ...row, runId: run.id })),
        })
      // Preserve other products in a shared development database and rank the combined list.
      await tx.$executeRaw`
        WITH standings AS (
          SELECT id, ROW_NUMBER() OVER (
            ORDER BY score DESC, upvotes DESC, "uniqueVisitors" DESC, views DESC, "productId"
          ) AS position
          FROM "ProductLeaderboardScore" WHERE "runId" = ${run.id} AND score > 0
        )
        UPDATE "ProductLeaderboardScore" AS s SET rank = standings.position
        FROM standings WHERE s.id = standings.id AND s.rank IS DISTINCT FROM standings.position
      `
    })
  }
  // A previously empty archive can otherwise stay cached for a day after reseeding.
  const { getRedisClient } = await import("@/lib/server/redis")
  const redis = await getRedisClient()
  if (redis) {
    try {
      const { invalidateHistoricalPeriodicLeaderboardCache } =
        await import("@/actions/public/leaderboard/actions")
      const { invalidateCacheByPrefix } = await import("@/lib/server/cache")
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
