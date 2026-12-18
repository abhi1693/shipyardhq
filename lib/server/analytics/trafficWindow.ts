import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { getSiteVisitSeries } from "./siteVisits"

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export async function getTrafficWindow() {
  "use cache"
  applyCache([TAGS.analytics], DEFAULT_TTL.medium)
  const days = await getSiteVisitSeries()
  const first = days[0]
  const last = days.at(-1)
  if (!first || !last) return null
  return {
    visits: days.reduce((sum, day) => sum + day.sessions, 0),
    period: dateFormat.formatRange(first.date, last.date),
  }
}
