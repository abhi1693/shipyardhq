import { revalidateMonthlyLeaderboard } from "@/lib/cache/revalidate"
import { ANALYTICS_REPORTING_WINDOW_DAYS } from "@/lib/analytics/reportingWindow"
import prisma from "@/lib/prisma"
import { expireCampaignInboxes } from "@/lib/submissions/expiry"
import { refreshProductInterestCache } from "@/lib/server/analytics/productInterest"
import { hasAnalyticsIngestionCoverage } from "@/lib/server/analytics/ingestion/coverage"
import {
  runAnalyticsIngestion,
  type IngestionJobKey,
} from "@/lib/server/analytics/ingestion"
import { cleanupExpiredUnusedDodoDiscounts } from "@/lib/server/dodoDiscountCleanup"
import { dispatchEvent } from "@/lib/server/events"
import { APP_EVENTS } from "@/lib/server/events/constants"
import { warmHistoricalPeriodicLeaderboardCache } from "@/actions/public/leaderboard/actions"
import { refreshHomepageFeedCacheFromWorker } from "@/lib/server/homepage/refresh"
import {
  getPreviousMonth,
  normalizeMonth,
  toMonthKey,
} from "@/lib/server/leaderboard/months"
import {
  computeLeaderboardWindow,
  generateLeaderboardRun,
} from "@/lib/server/leaderboard/v2"
import {
  processLeaderboardPeriodWinners,
  processLeaderboardWinnersForRun,
  type PeriodCadence,
} from "@/lib/server/leaderboard/winners"
import { publishDueLaunches } from "@/lib/server/productLaunches"
import { refreshProductPlanGrantCachesFromWorker } from "@/lib/server/productPlanGrantCache"
import { expireBoostedPlans } from "@/lib/server/planExpiration"
import type { ScheduledJobName } from "@/lib/server/jobs/scheduled"

type ScheduledJobHandler = () => Promise<unknown>

export type ScheduledJobRunResult = {
  jobName: ScheduledJobName
  result: unknown
}

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS
const DEFAULT_TRENDING_CURRENT_WINDOW_DAYS = 1
const DEFAULT_TRENDING_PREVIOUS_WINDOW_DAYS = 1
const DEFAULT_TRENDING_MIN_SCORE = 5
const DEFAULT_TRENDING_MIN_RATIO = 1.5
const DEFAULT_TRENDING_LIMIT = 1
const TRENDING_TTL_MS = DAY_MS
const CLOUDFLARE_INGESTION_REFRESH_DAYS = 7

const ANALYTICS_SYNC_JOBS: IngestionJobKey[] = [
  "category_page_traffic_daily",
  "tag_page_traffic_daily",
  "product_traffic_daily",
  "product_traffic_breakdowns",
  "site_traffic_daily",
  "site_traffic_breakdowns",
]

const SCHEDULED_JOB_HANDLERS = {
  "analytics-product-interest": runAnalyticsProductInterestJob,
  "analytics-sync": runAnalyticsSyncJob,
  "badges-trending": runBadgesTrendingJob,
  "dodo-discounts-cleanup": runDodoDiscountsCleanupJob,
  "publish-launches": runPublishLaunchesJob,
  "expire-campaign-inboxes": () => expireCampaignInboxes(prisma),
  "expire-plans": runExpirePlansJob,
  "homepage-feed-refresh": runHomepageFeedRefreshJob,
  "leaderboard-highlights-day": () => runLeaderboardHighlightsJob("day"),
  "leaderboard-highlights-week": () => runLeaderboardHighlightsJob("week"),
  "leaderboard-historical-cache": runLeaderboardHistoricalCacheJob,
  "leaderboard-refresh": runLeaderboardRefreshJob,
  "monthly-leaderboard": runMonthlyLeaderboardJob,
} satisfies Record<ScheduledJobName, ScheduledJobHandler>

export async function runScheduledJob(
  jobName: ScheduledJobName,
): Promise<ScheduledJobRunResult> {
  const handler = SCHEDULED_JOB_HANDLERS[jobName]
  if (!handler) {
    throw new Error(`No handler registered for scheduled job "${jobName}"`)
  }

  const result = await handler()
  return { jobName, result }
}

async function runPublishLaunchesJob() {
  const ids = await publishDueLaunches()
  if (ids.length) {
    await refreshProductPlanGrantCachesFromWorker(
      ids,
      "scheduled.publish-launches",
    )
  }
  return { published: ids.length }
}

async function runExpirePlansJob() {
  const result = await expireBoostedPlans()
  const boostCount = result.count ?? 0
  const recurringCount = result.recurringCount ?? 0
  const totalExpired = boostCount + recurringCount

  if (!totalExpired) {
    console.info("[scheduled.expire-plans] noop")
  } else {
    console.info("[scheduled.expire-plans] expired boosts", {
      count: totalExpired,
      boostsExpired: result.expired.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        planName: item.planName,
        boostForDays: item.boostForDays,
      })),
      recurringExpired: (result.recurringExpired || []).map((item) => ({
        productId: item.productId,
        productName: item.productName,
        planName: item.planName,
        status: item.status,
        subscriptionId: item.subscriptionId ?? undefined,
      })),
    })
  }

  return { success: true, ...result }
}

async function runMonthlyLeaderboardJob() {
  const targetMonth = getPreviousMonth(new Date())
  const periodStart = normalizeMonth(targetMonth)
  const periodEnd = new Date(
    Date.UTC(periodStart.getUTCFullYear(), periodStart.getUTCMonth() + 1, 1),
  )

  console.info("[scheduled.monthly-leaderboard] run started", {
    month: targetMonth.toISOString(),
  })
  const result = await generateLeaderboardRun({
    periodStart,
    periodEnd,
    asOf: new Date(),
  })
  if (result.deferred) {
    console.info("[scheduled.monthly-leaderboard] run deferred", {
      month: targetMonth.toISOString(),
      reason: "analytics-pending",
    })
    return {
      success: true,
      deferred: true,
      reason: "analytics-pending",
      result,
    }
  }

  const monthKey = toMonthKey(periodStart)
  console.info("[scheduled.monthly-leaderboard] leaderboard generated", {
    monthKey,
    runId: result.runId,
    scores: result.scores,
    windowEnd: result.windowEnd.toISOString(),
  })
  revalidateMonthlyLeaderboard(monthKey, "revalidate")
  const winners = await processLeaderboardWinnersForRun(result.runId)
  console.info("[scheduled.monthly-leaderboard] winner processing", {
    monthKey,
    processed: winners.processed,
    alreadyProcessed: winners.alreadyProcessed,
    skipped: winners.skipped,
  })

  return { success: true, winners, result }
}

async function runLeaderboardHighlightsJob(period: PeriodCadence) {
  const limit = 3
  const result = await processLeaderboardPeriodWinners({ period, limit })
  if (
    period === "week" &&
    "reason" in result &&
    result.reason === "analytics-pending"
  ) {
    throw new Error(
      "Weekly standings are awaiting the completed traffic rollup.",
    )
  }
  return {
    success: true,
    limit,
    periods: [period],
    results: [{ period, result }],
  }
}

async function runLeaderboardRefreshJob() {
  const now = new Date()
  await dispatchEvent(APP_EVENTS.LEADERBOARD_REFRESH, {
    asOf: now.toISOString(),
  })
  return { success: true, enqueued: true, asOf: now.toISOString() }
}

async function runLeaderboardHistoricalCacheJob() {
  const startedAt = new Date()
  console.info("[scheduled.leaderboard-historical-cache] run started", {
    startedAt: startedAt.toISOString(),
  })

  const result = await warmHistoricalPeriodicLeaderboardCache({ limit: 100 })
  console.info("[scheduled.leaderboard-historical-cache] run completed", result)
  return result
}

async function runHomepageFeedRefreshJob() {
  console.info("[scheduled.homepage-feed-refresh] run started")
  const result = await refreshHomepageFeedCacheFromWorker(
    "scheduled.homepage-feed-refresh",
  )
  console.info("[scheduled.homepage-feed-refresh] run completed", result)
  return result
}

async function runBadgesTrendingJob() {
  const now = new Date()
  const currentWindowDays = DEFAULT_TRENDING_CURRENT_WINDOW_DAYS
  const previousWindowDays = DEFAULT_TRENDING_PREVIOUS_WINDOW_DAYS
  const minScore = DEFAULT_TRENDING_MIN_SCORE
  const minRatio = DEFAULT_TRENDING_MIN_RATIO
  const limit = DEFAULT_TRENDING_LIMIT

  const currentEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
  const currentStart = new Date(
    currentEnd.getTime() - currentWindowDays * DAY_MS,
  )
  const previousStart = new Date(
    currentStart.getTime() - previousWindowDays * DAY_MS,
  )
  const previousEnd = currentStart

  const hasTrafficRollup = await hasAnalyticsIngestionCoverage(
    "product_traffic_daily",
    {
      start: previousStart,
      end: new Date(currentEnd.getTime() - DAY_MS),
    },
  )
  if (!hasTrafficRollup) {
    return {
      success: true,
      deferred: true,
      assignedCount: 0,
      candidatesChecked: 0,
      reason: "analytics-pending",
    }
  }

  const [currentScores, previousScores] = await Promise.all([
    computeLeaderboardWindow({
      periodStart: currentStart,
      periodEnd: currentEnd,
      asOf: currentEnd,
      limit,
    }),
    computeLeaderboardWindow({
      periodStart: previousStart,
      periodEnd: previousEnd,
      asOf: previousEnd,
      limit: limit * 2,
    }),
  ])

  const previousMap = new Map<string, number>()
  for (const row of previousScores) {
    previousMap.set(row.productId, row.score)
  }

  const candidates = currentScores.filter((row) => {
    const prev = previousMap.get(row.productId) ?? 0
    const ratio = prev > 0 ? row.score / prev : row.score > 0 ? row.score : 0
    return row.score >= minScore && ratio >= minRatio
  })

  const assigned: Array<{ productId: string; badgeId: string }> = []
  let remaining = limit

  for (const row of candidates) {
    if (remaining <= 0) break

    const product = await prisma.product.findUnique({
      where: { id: row.productId },
      select: { id: true, status: true },
    })
    if (!product || product.status !== "published") continue

    const activeTrending = await prisma.productBadge.findFirst({
      where: {
        productId: product.id,
        badge: "trending",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
    })
    if (activeTrending) continue

    const expiresAt = new Date(now.getTime() + TRENDING_TTL_MS)
    const badge = await prisma.productBadge.create({
      data: {
        productId: product.id,
        badge: "trending",
        expiresAt,
      },
    })

    await dispatchEvent(APP_EVENTS.BADGE_ASSIGNED, {
      id: badge.id,
      productId: product.id,
      badge: "trending",
      expiresAt,
    })

    assigned.push({ productId: product.id, badgeId: badge.id })
    remaining -= 1
  }

  return {
    success: true,
    assignedCount: assigned.length,
    candidatesChecked: candidates.length,
    params: {
      currentWindowDays,
      previousWindowDays,
      minScore,
      minRatio,
      limit,
    },
  }
}

async function runAnalyticsProductInterestJob() {
  const days = ANALYTICS_REPORTING_WINDOW_DAYS
  const topLimit = 60
  const perCategoryLimit = 60
  const alsoViewedLimit = 12
  const skipAlsoViewed = true

  const result = await refreshProductInterestCache({
    days,
    topLimit,
    perCategoryLimit,
    alsoViewedLimit,
    skipAlsoViewed,
  })

  return {
    days,
    topLimit,
    perCategoryLimit,
    alsoViewedLimit,
    skipAlsoViewed,
    ...result,
  }
}

async function runAnalyticsSyncJob() {
  return runAnalyticsIngestion({
    // Independent of the reporting window: this is the repair range available
    // from Cloudflare's short-lived zone analytics retention.
    days: CLOUDFLARE_INGESTION_REFRESH_DAYS,
    jobs: ANALYTICS_SYNC_JOBS,
  })
}

async function runDodoDiscountsCleanupJob() {
  console.info("[scheduled.dodo:discounts.cleanup] run started")
  const result = await cleanupExpiredUnusedDodoDiscounts()
  console.info("[scheduled.dodo:discounts.cleanup] run completed", {
    scanned: result.scanned,
    eligible: result.eligible,
    deleted: result.deleted.length,
    failed: result.failed.length,
    dryRun: result.dryRun,
  })

  if (result.failed.length > 0 && !result.dryRun) {
    console.error("[scheduled.dodo:discounts.cleanup] partial failure", {
      failed: result.failed.slice(0, 25),
      failedCount: result.failed.length,
    })
    throw new Error(
      `Dodo discount cleanup failed for ${result.failed.length} discounts`,
    )
  }

  return { success: true, ...result }
}
