import { editionEnd, weekOf } from "@/lib/homepage/edition"

export function launchDay(date: Date) {
  return date.toISOString().slice(0, 10)
}

export function isLaunchDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && launchDay(date) === value
}

export function readLaunchDay(data: FormData, today: string) {
  const dates = data.getAll("launchDate")
  if (dates.length === 0) return today
  const day = dates[0]
  return dates.length === 1 && isLaunchDay(day) && day >= today ? day : null
}

export function earliestLaunchDay(today: string, lastLaunch: string | null) {
  if (!lastLaunch) return today
  const next = launchDay(editionEnd(weekOf(new Date(lastLaunch))))
  return next > today ? next : today
}

const longDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export function formatLaunchDay(day: string | Date) {
  return longDate.format(new Date(day))
}

export function formatLaunchWeek(day: string) {
  const start = weekOf(new Date(day))
  const end = editionEnd(start)
  end.setUTCDate(end.getUTCDate() - 1)
  return longDate.formatRange(new Date(start), end).replace(/\s+/g, " ")
}

export type LaunchSummary = {
  today: string
  lastLaunch: string | null
  lastPublicLaunch: string | null
  scheduled: string | null
  paid: boolean
  hasCredit: boolean
}
