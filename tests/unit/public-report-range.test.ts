import { describe, expect, it } from "vitest"
import {
  publicReportRange,
  dailyVisitPoints,
} from "@/lib/analytics/publicReportRange"

describe("public analytics periods", () => {
  it.each([
    ["7", "2026-06-24"],
    ["28", "2026-06-03"],
    ["3m", "2026-04-01"],
    ["6m", "2026-01-01"],
    ["custom", "2026-06-03"],
  ])("anchors %s to the latest completed day", (range, start) => {
    const { window } = publicReportRange({ range }, "2026-06-30")
    expect(window.startDate).toBe(start)
    expect(window.endDate).toBe("2026-06-30")
  })
  it("clamps the start to the last day of a shorter month in UTC", () => {
    expect(
      publicReportRange({ range: "6m" }, "2024-08-30").window.startDate,
    ).toBe("2024-02-29")
  })
  it("preserves gaps separately from observed zero visits", () => {
    const { window } = publicReportRange({ range: "7" }, "2026-01-04")
    expect(
      dailyVisitPoints(window, [
        { date: "2025-12-30", sessions: 0 },
        { date: "2026-01-02", sessions: 13 },
      ]).map((point) => point.visits),
    ).toEqual([null, 0, null, null, 13, null, null])
  })
})
