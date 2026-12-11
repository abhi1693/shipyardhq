// Keep public labels and the values sent to chart components at the same precision.
export function roundPublicCount(value: number) {
  if (value <= 0) return 0
  if (value < 10) return 5
  const step = Math.max(10, 10 ** (Math.floor(Math.log10(value)) - 1))
  return Math.round(value / step) * step
}

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumSignificantDigits: 2,
})

export function formatPublicCount(value: number) {
  const rounded = roundPublicCount(value)
  return rounded > 0 && rounded < 10 ? "<10" : compact.format(rounded)
}

export function trafficShare(count: number, total: number) {
  return total > 0 ? (count / total) * 100 : null
}

// Allocate the remaining tenths to the largest remainders so the displayed shares sum to 100%.
export function normalizedTrafficShares(counts: number[]): (number | null)[] {
  const total = counts.reduce((sum, count) => sum + count, 0)
  if (!total) return counts.map(() => null)

  const tenths = counts.map((count) => Math.floor((count * 1000) / total))
  const remaining = 1000 - tenths.reduce((sum, value) => sum + value, 0)
  const remainders = counts.map((count, index) => ({
    index,
    remainder: (count * 1000) % total,
  }))
  remainders.sort((a, b) => b.remainder - a.remainder)
  for (const { index } of remainders.slice(0, remaining)) tenths[index] += 1
  return tenths.map((value) => value / 10)
}

export function compareTrafficShare(
  count: number,
  total: number,
  previousCount: number | undefined,
  previousTotal: number,
) {
  const share = trafficShare(count, total)
  const prior =
    previousCount == null ? null : trafficShare(previousCount, previousTotal)
  return {
    share,
    change: share == null || prior == null ? null : share - prior,
  }
}

export function formatTrafficShare(share: number | null) {
  if (share == null) return "Unavailable"
  if (share > 0 && share < 0.1) return "<0.1%"
  return (
    new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(share) +
    "%"
  )
}
