export function launchDay(date: Date) {
  return date.toISOString().slice(0, 10)
}

// Only this product’s public appearance occupies the day. A site may have
// used its free launch on another listing without booking this product.
export function earliestRelaunchDay(
  today: string,
  lastPublicLaunch: string | null,
) {
  if (lastPublicLaunch !== today) return today
  const next = new Date(today)
  next.setUTCDate(next.getUTCDate() + 1)
  return launchDay(next)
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

const longDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export function formatLaunchDay(day: string | Date) {
  return longDate.format(new Date(day))
}

export type LaunchSummary = {
  today: string
  lastLaunch: string | null
  lastPublicLaunch: string | null
  scheduled: string | null
  paid: boolean
  hasCredit: boolean
}
