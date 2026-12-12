"use server"

import { format, formatISO, startOfDay, subDays } from "date-fns"
import { auth } from "@clerk/nextjs/server"

import { ANALYTICS_REPORTING_WINDOW_DAYS } from "@/lib/analytics/reportingWindow"
import prisma from "@/lib/prisma"
import { productPath } from "@/lib/routes"
import { getAvailableProductAnalyticsReportingWindow } from "@/lib/server/analytics/reportingWindow"
import { getAnalyticsProvider } from "@/lib/server/analytics/store"
import { requireSyncedMember } from "@/lib/server/syncUserFromClerk"
import type { ProductTrafficSummaryPoint } from "@/types/analytics"

function buildViewsOverTime({
  analyticsTimeseries,
  windowDays,
  today,
}: {
  analyticsTimeseries: Array<{
    date: string
    pageViews: number
    uniqueVisitors: number
  }>
  windowDays: number
  today: Date
}): ProductTrafficSummaryPoint[] {
  const totalsByDay = new Map<
    string,
    { views: number; uniqueVisitors: number }
  >()

  for (const point of analyticsTimeseries) {
    const dayKey = formatISO(startOfDay(new Date(point.date)), {
      representation: "date",
    })
    const current = totalsByDay.get(dayKey) ?? { views: 0, uniqueVisitors: 0 }
    totalsByDay.set(dayKey, {
      views: current.views + (point.pageViews ?? 0),
      uniqueVisitors: current.uniqueVisitors + (point.uniqueVisitors ?? 0),
    })
  }

  return Array.from({ length: windowDays }).map((_, index) => {
    const date = subDays(today, windowDays - 1 - index)
    const key = formatISO(date, { representation: "date" })
    const entry = totalsByDay.get(key)
    return {
      date: key,
      label: format(date, "MMM d"),
      views: entry?.views ?? 0,
      uniqueVisitors: entry?.uniqueVisitors ?? 0,
    }
  })
}

export async function getMemberTrafficOverview() {
  const { userId } = await auth.protect()
  const user = await requireSyncedMember(userId)
  const [listings, draft] = await Promise.all([
    prisma.product.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        slug: true,
        name: true,
        logo: true,
        status: true,
        updatedAt: true,
      },
    }),
    prisma.productDraft.findFirst({
      where: {
        userId: user.id,
        mode: "member",
        updatedAt: { gt: prisma.productDraft.fields.createdAt },
      },
      orderBy: { updatedAt: "desc" },
      select: { id: true, currentStep: true },
    }),
  ])
  const snapshot = {
    draft,
    firstName: user.firstName,
    products: listings.slice(0, 4),
    count: listings.length,
  }
  if (!listings.length) return { ...snapshot, traffic: null }

  const reportingWindow = await getAvailableProductAnalyticsReportingWindow({
    includeAdvanced: false,
    maxDays: ANALYTICS_REPORTING_WINDOW_DAYS,
  })
  const pagePaths = listings.flatMap(({ slug }) => {
    const path = productPath(slug)
    return [path, path + "/"]
  })
  const [summary, clicks] = await Promise.all([
    getAnalyticsProvider("cache").getProductTraffic({
      pagePaths,
      dateRange: {
        startDate: reportingWindow.startDate,
        endDate: reportingWindow.endDate,
      },
      includeAdvanced: false,
    }),
    prisma.productAnalytics.aggregate({
      where: { productId: { in: listings.map(({ id }) => id) } },
      _sum: { websiteClicks: true },
    }),
  ])
  return {
    ...snapshot,
    traffic: {
      views: summary?.pageViews ?? 0,
      visitors: summary?.uniqueVisitors ?? 0,
      clicks: clicks._sum.websiteClicks ?? 0,
      points: buildViewsOverTime({
        analyticsTimeseries: summary?.timeseries ?? [],
        windowDays: reportingWindow.days,
        today: reportingWindow.end,
      }),
    },
  }
}
