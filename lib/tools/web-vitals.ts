export const coreMetrics = [
  {
    key: "LARGEST_CONTENTFUL_PAINT_MS",
    short: "LCP",
    fullName: "Largest Contentful Paint",
    name: "Loading speed",
    detail: "When the largest image or text appears.",
    good: 2500,
    moderate: 4000,
    action:
      "Inspect the largest image or text block. Check when its download starts and how long the server takes to respond.",
  },
  {
    key: "CUMULATIVE_LAYOUT_SHIFT_SCORE",
    short: "CLS",
    fullName: "Cumulative Layout Shift",
    name: "Visual stability",
    detail: "How much content moves unexpectedly.",
    good: 0.1,
    moderate: 0.25,
    action:
      "Check shifting images, ads and embeds. Reserve their space before they load.",
  },
  {
    key: "INTERACTION_TO_NEXT_PAINT",
    short: "INP",
    fullName: "Interaction to Next Paint",
    name: "Responsiveness",
    detail: "How quickly the page reacts to a click, tap or key press.",
    good: 200,
    moderate: 500,
    action:
      "Record a slow click or tap in the browser performance panel. Split long event handlers and defer work that can wait until after the next paint.",
  },
] as const

export type Rating = "Good" | "Needs improvement" | "Poor" | "Unavailable"

export function scoreRating(score?: number | null): Rating {
  if (score == null) return "Unavailable"
  const rounded = Math.round(score * 100)
  return rounded >= 90 ? "Good" : rounded >= 50 ? "Needs improvement" : "Poor"
}

function formatMetric(short: string, value: number) {
  if (short === "INP") return value + " ms"
  return short === "CLS" ? value.toFixed(2) : `${value / 1000} s`
}

export function assessVitals(
  metrics?: Record<
    string,
    { percentile?: number | null; distributions?: { proportion: number }[] }
  >,
) {
  const values = coreMetrics.map((metric) => {
    const raw = metrics?.[metric.key]?.percentile
    const value = raw != null && metric.short === "CLS" ? raw / 100 : raw
    let rating: Rating = "Unavailable"
    if (value != null)
      rating =
        value <= metric.good
          ? "Good"
          : value <= metric.moderate
            ? "Needs improvement"
            : "Poor"
    const target = formatMetric(metric.short, metric.good)
    const upper = formatMetric(metric.short, metric.moderate)
    const ranges = [
      { label: "Good", interval: `≤ ${target}` },
      { label: "Needs improvement", interval: `> ${target} to ${upper}` },
      { label: "Poor", interval: `> ${upper}` },
    ] as const
    const bins = metrics?.[metric.key]?.distributions
    const shares =
      bins?.length === ranges.length && bins.some((b) => b.proportion > 0)
        ? bins.map((b) => b.proportion)
        : undefined
    const display = value == null ? "—" : formatMetric(metric.short, value)
    const excess =
      value != null && value > metric.good
        ? metric.short === "CLS"
          ? (value - metric.good).toFixed(2)
          : Math.round(value - metric.good) + " ms"
        : null
    return { ...metric, value, rating, display, target, ranges, shares, excess }
  })
  const available = values.filter((m) => m.value != null)
  // PSI can assess LCP and CLS together when INP has insufficient samples.
  const verdict = values.some((m) => m.short !== "INP" && m.value == null)
    ? "Insufficient data"
    : available.every((m) => m.rating === "Good")
      ? "Passed"
      : "Failed"
  return {
    values,
    available,
    verdict,
  }
}
