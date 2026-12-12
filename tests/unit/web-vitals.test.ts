import { expect, it } from "vitest"
import { assessVitals, scoreRating } from "@/lib/tools/web-vitals"

function assess(lcp?: number, cls?: number, inp?: number | null) {
  return assessVitals({
    LARGEST_CONTENTFUL_PAINT_MS: { percentile: lcp },
    CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: cls },
    INTERACTION_TO_NEXT_PAINT: { percentile: inp },
  })
}

it("uses inclusive field thresholds and the PageSpeed CLS scale", () => {
  expect(assess(2500, 10, 200).verdict).toBe("Passed")
  const moderate = assess(4000, 25, 500)
  expect(moderate.verdict).toBe("Failed")
  expect(moderate.values.map((m) => m.rating)).toEqual(
    Array(2).fill("Needs improvement"),
  )
  expect(moderate.values[1].display).toBe("0.25")
  expect(assess(4001, 26, 501).values.map((m) => m.rating)).toEqual(
    Array(2).fill("Poor"),
  )
})

it("permits missing INP, requires LCP and CLS, and preserves zero", () => {
  expect(assess(1500, 0).verdict).toBe("Passed")
  expect(assess(1500, 0, null).verdict).toBe("Passed")
  const slowInteraction = assess(1500, 0, 201)
  expect(slowInteraction.values.map((m) => m.short)).toEqual(["LCP", "CLS"])
  expect(slowInteraction.verdict).toBe("Failed")
  expect(assess(4001, 0).verdict).toBe("Failed")
  expect(assess(undefined, 0, 10).verdict).toBe("Insufficient data")
  expect(assess(1500, undefined, 800).verdict).toBe("Insufficient data")
  expect(assess().available).toEqual([])
})

it("interprets Lighthouse scores independently of the field assessment", () => {
  expect([0, 0.49, 0.5, 0.89, 0.9, 1, null].map(scoreRating)).toEqual([
    "Poor",
    "Poor",
    "Needs improvement",
    "Needs improvement",
    "Good",
    "Good",
    "Unavailable",
  ])
})

it("shows the field cutoffs without inventing a distribution for missing data", () => {
  const { values } = assessVitals({
    CUMULATIVE_LAYOUT_SHIFT_SCORE: {
      percentile: 25,
      distributions: [
        { proportion: 0 },
        { proportion: 0.8 },
        { proportion: 0.2 },
      ],
    },
  })
  expect(values.map((m) => m.ranges.map((r) => r.interval))).toEqual([
    ["≤ 2.5 s", "> 2.5 s to 4 s", "> 4 s"],
    ["≤ 0.10", "> 0.10 to 0.25", "> 0.25"],
  ])
  expect(values[1].shares).toEqual([0, 0.8, 0.2])
  expect(values[0].shares).toBeUndefined()
})
