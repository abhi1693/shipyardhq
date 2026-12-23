import { fieldAssessment, vitalsDownloads } from "@/lib/tools/vitals-report"
import type { PageSpeedReport } from "@/lib/tools/page-speed-report"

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
    Array(3).fill("Needs improvement"),
  )
  expect(moderate.values[1].display).toBe("0.25")
  expect(assess(4001, 26, 501).values.map((m) => m.rating)).toEqual(
    Array(3).fill("Poor"),
  )
})

it("permits missing INP, requires LCP and CLS, and preserves zero", () => {
  expect(assess(1500, 0).verdict).toBe("Passed")
  expect(assess(1500, 0, null).verdict).toBe("Passed")
  const slowInteraction = assess(1500, 0, 201)
  expect(slowInteraction.values.map((m) => m.short)).toEqual([
    "LCP",
    "CLS",
    "INP",
  ])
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
    ["≤ 200 ms", "> 200 ms to 500 ms", "> 500 ms"],
  ])
  expect(values[1].shares).toEqual([0, 0.8, 0.2])
  expect(values[0].shares).toBeUndefined()
})

function run(inp?: number): PageSpeedReport {
  return {
    strategy: "mobile",
    findings: [],
    lighthouseResult: {
      finalUrl: "https://example.com/",
      categories: {},
      audits: {},
    },
    loadingExperience: {
      metrics: {
        LARGEST_CONTENTFUL_PAINT_MS: { percentile: 1900 },
        CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 4 },
        INTERACTION_TO_NEXT_PAINT: { percentile: inp },
      },
    },
  }
}

it("explains a failed interaction even when loading and stability pass", () => {
  const result = fieldAssessment(run(640))
  expect(result.verdict).toBe("Failed")
  expect(result.summary).toContain("440 ms above")
  expect(result.attention).toMatchObject([
    { short: "INP", display: "640 ms", rating: "Poor", target: "200 ms" },
  ])
  expect(fieldAssessment(run()).summary).toContain("too few interactions")
  expect(fieldAssessment(run(200)).verdict).toBe("Passed")
})

it("distinguishes incomplete page records from site and lab measurements", () => {
  const originLoadingExperience = run(640).loadingExperience
  const lab = { ...run(), loadingExperience: undefined }
  expect(fieldAssessment(lab).scope).toBe("No field data")
  expect(fieldAssessment({ ...lab, originLoadingExperience }).scope).toBe(
    "Site-wide",
  )
  const result = fieldAssessment({
    ...lab,
    originLoadingExperience,
    loadingExperience: {
      metrics: { LARGEST_CONTENTFUL_PAINT_MS: { percentile: 2835 } },
    },
  })
  expect(result.scope).toBe("This page")
  expect(result.verdict).toBe("Insufficient data")
  expect(result.attention[0].excess).toBe("335 ms")
})

it("exports both device results with safe evidence cells", () => {
  const { csv, markdown } = vitalsDownloads([
    run(640),
    {
      ...run(172),
      strategy: "desktop",
      findings: [
        { id: "sample", category: "seo", title: "=sample", elements: ["a|b"] },
      ],
    },
  ])
  for (const output of [csv, markdown]) {
    for (const text of [
      "mobile",
      "desktop",
      "640 ms",
      "172 ms",
      "Failed",
      "Passed",
    ])
      expect(output).toContain(text)
  }
  expect(csv).toContain("'=sample")
  expect(markdown).toContain("a\\|b")
})
