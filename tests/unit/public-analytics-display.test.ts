import { describe, expect, it } from "vitest"
import {
  compareTrafficShare,
  normalizedTrafficShares,
  formatTrafficShare,
  formatPublicCount,
  roundPublicCount,
} from "@/lib/analytics/publicDisplay"

describe("public traffic summaries", () => {
  it.each([
    [0, 0, "0"],
    [1, 5, "<10"],
    [9, 5, "<10"],
    [43, 40, "40"],
    [5604, 5600, "5.6K"],
    [1567817, 1600000, "1.6M"],
  ])(
    "coarsens %i before chart serialization and tooltip rendering",
    (raw, chart, label) => {
      expect(roundPublicCount(raw)).toBe(chart)
      expect(formatPublicCount(raw)).toBe(label)
      expect(formatPublicCount(chart)).toBe(label)
    },
  )
})

describe("traffic shares", () => {
  it("compares shares against each period’s full traffic", () => {
    expect(compareTrafficShare(60, 1000, 80, 2000)).toEqual({
      share: 6,
      change: 2,
    })
  })
  it("preserves observed zeroes and distinguishes missing comparisons", () => {
    expect(compareTrafficShare(0, 1000, 10, 1000)).toEqual({
      share: 0,
      change: -1,
    })
    expect(compareTrafficShare(50, 1000, undefined, 1000)).toEqual({
      share: 5,
      change: null,
    })
    expect(compareTrafficShare(50, 1000, 0, 0)).toEqual({
      share: 5,
      change: null,
    })
    expect(compareTrafficShare(0, 0, 0, 1000)).toEqual({
      share: null,
      change: null,
    })
  })
  it("labels small shares and unavailable denominators", () => {
    expect(formatTrafficShare(0.02)).toBe("<0.1%")
    expect(formatTrafficShare(null)).toBe("Unavailable")
  })
})

describe("normalized panel shares", () => {
  it.each([
    [
      [1, 1, 1],
      [33.4, 33.3, 33.3],
    ],
    [
      [1, 2, 3],
      [16.7, 33.3, 50],
    ],
    [
      [0, 8],
      [0, 100],
    ],
    [[2], [100]],
    [
      [0, 0],
      [null, null],
    ],
    [[], []],
  ])("apportions %j using the displayed counts", (counts, expected) => {
    expect(normalizedTrafficShares(counts as number[])).toEqual(expected)
  })
})
