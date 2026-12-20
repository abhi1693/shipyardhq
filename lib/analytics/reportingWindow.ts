export const ANALYTICS_REPORTING_WINDOW_DAYS = 30

export function formatAnalyticsReportingWindowLabel(days: number) {
  const normalizedDays = Math.max(1, Math.floor(days))
  return `Last ${normalizedDays} ${normalizedDays === 1 ? "day" : "days"}`
}

export function formatAnalyticsReportingWindowShortLabel(days: number) {
  return `${Math.max(1, Math.floor(days))}d`
}

export const ANALYTICS_REPORTING_WINDOW_LABEL =
  formatAnalyticsReportingWindowLabel(ANALYTICS_REPORTING_WINDOW_DAYS)

export const ANALYTICS_REPORTING_WINDOW_SHORT_LABEL =
  formatAnalyticsReportingWindowShortLabel(ANALYTICS_REPORTING_WINDOW_DAYS)

export type AnalyticsReportingWindow = {
  days: number
  start: Date
  end: Date
  startDate: string
  endDate: string
}

const DAY_IN_MS = 24 * 60 * 60 * 1000

function startOfUtcDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
}

function addUtcDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_IN_MS)
}

export function analyticsWindowEndingOn(
  end: Date,
  days: number,
): AnalyticsReportingWindow {
  const normalizedDays = Math.max(1, Math.floor(days))
  const normalizedEnd = startOfUtcDay(end)
  const start = addUtcDays(normalizedEnd, -(normalizedDays - 1))

  return {
    days: normalizedDays,
    start,
    end: normalizedEnd,
    startDate: start.toISOString().slice(0, 10),
    endDate: normalizedEnd.toISOString().slice(0, 10),
  }
}

export function getCompletedAnalyticsWindow(
  days = ANALYTICS_REPORTING_WINDOW_DAYS,
  referenceDate = new Date(),
): AnalyticsReportingWindow {
  return analyticsWindowEndingOn(addUtcDays(referenceDate, -1), days)
}

export function getDirectoryVisitorWindow(end: Date) {
  return analyticsWindowEndingOn(end, ANALYTICS_REPORTING_WINDOW_DAYS)
}

export function getAnalyticsReportingWindow(
  referenceDate = new Date(),
): AnalyticsReportingWindow {
  return getCompletedAnalyticsWindow(
    ANALYTICS_REPORTING_WINDOW_DAYS,
    referenceDate,
  )
}

export function getPreviousAnalyticsReportingWindow(
  currentWindow: AnalyticsReportingWindow,
): AnalyticsReportingWindow {
  return analyticsWindowEndingOn(
    addUtcDays(currentWindow.start, -1),
    currentWindow.days,
  )
}
