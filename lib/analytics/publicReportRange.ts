import type { AnalyticsReportingWindow } from "./reportingWindow"

export type ReportQuery = Record<string, string | string[] | undefined>
export const reportPresets = [
  { value: "7", label: "7 days" },
  { value: "28", label: "28 days" },
  { value: "3m", label: "3 months" },
  { value: "6m", label: "6 months" },
] as const
export type ReportPreset = (typeof reportPresets)[number]["value"]
const dayMs = 86_400_000

// Calendar-month presets use an exclusive end so a report ending June 30 starts January 1.
function monthsBefore(date: Date, months: number) {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() - months
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)))
}

export function publicReportRange(query: ReportQuery, latest: string) {
  const preset =
    reportPresets.find((option) => option.value === query.range)?.value ?? "28"
  const end = new Date(latest)
  const exclusiveEnd = new Date(+end + dayMs)
  const start =
    preset === "3m" || preset === "6m"
      ? monthsBefore(exclusiveEnd, preset === "3m" ? 3 : 6)
      : new Date(+exclusiveEnd - Number(preset) * dayMs)
  const window: AnalyticsReportingWindow = {
    start,
    end,
    startDate: start.toISOString().slice(0, 10),
    endDate: latest,
    days: (+end - +start) / dayMs + 1,
  }
  return { preset, window }
}

export function dailyVisitPoints(
  window: AnalyticsReportingWindow,
  rows: { date: string; sessions: number }[],
) {
  const visits = new Map(
    rows.map((row) => [row.date.slice(0, 10), row.sessions]),
  )
  return Array.from({ length: window.days }, (_, index) => {
    const date = new Date(+window.start + index * dayMs)
    return { date, visits: visits.get(date.toISOString().slice(0, 10)) ?? null }
  })
}
