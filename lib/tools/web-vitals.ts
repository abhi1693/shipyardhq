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
] as const

export type Rating = "Good" | "Needs improvement" | "Poor" | "Unavailable"

export function scoreRating(score?: number | null): Rating {
  if (score == null) return "Unavailable"
  const rounded = Math.round(score * 100)
  return rounded >= 90 ? "Good" : rounded >= 50 ? "Needs improvement" : "Poor"
}

function formatMetric(short: string, value: number) {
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
    return { ...metric, value, rating, display, target, ranges, shares }
  })
  const interaction = metrics?.INTERACTION_TO_NEXT_PAINT?.percentile
  const available = values.filter((m) => m.value != null)
  // PSI can assess LCP and CLS together when INP has insufficient samples.
  const verdict =
    available.length < values.length
      ? "Insufficient data"
      : available.every((m) => m.rating === "Good") &&
          (interaction == null || interaction <= 200)
        ? "Passed"
        : "Failed"
  return {
    values,
    available,
    verdict,
  }
}
