import { editionEnd, weekOf } from "@/lib/homepage/edition"
import type { Prisma } from "@/lib/vendor/prisma/client"

type Period = "day" | "week" | "month"

export function getPeriodWindow(period: Period, now: Date = new Date()) {
  if (period === "week") {
    const start = weekOf(now)
    return { periodStart: new Date(start), periodEnd: editionEnd(start) }
  }
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()
  const day = now.getUTCDate()
  return period === "day"
    ? {
        periodStart: new Date(Date.UTC(year, month, day)),
        periodEnd: new Date(Date.UTC(year, month, day + 1)),
      }
    : {
        periodStart: new Date(Date.UTC(year, month, 1)),
        periodEnd: new Date(Date.UTC(year, month + 1, 1)),
      }
}

export function getPreviousCompletedPeriodWindow(period: Period, now: Date) {
  const { periodStart } = getPeriodWindow(period, now)
  return getPeriodWindow(period, new Date(periodStart.getTime() - 1))
}

export function launchedBetween(gte: Date, lt: Date): Prisma.ProductWhereInput {
  return {
    launches: {
      some: { state: "launched", launchDate: { gte, lt } },
    },
  }
}
