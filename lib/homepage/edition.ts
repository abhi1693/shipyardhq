const DAY = 86_400_000

export function weekOf(date: Date) {
  const day = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  )
  return new Date(day - ((date.getUTCDay() + 6) % 7) * DAY)
    .toISOString()
    .slice(0, 10)
}

export function isEditionWeek(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && weekOf(date) === value
}

export function editionEnd(week: string) {
  return new Date(Date.parse(week) + 7 * DAY)
}

export function editionPath(week: string, page = 1) {
  return `/?week=${week}${page > 1 ? `&page=${page}` : ""}`
}

export function editionDate(
  date: string | Date,
  options: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(date))
}
