import { describe, expect, it } from "vitest"
import {
  editionEnd,
  editionPath,
  isEditionWeek,
  weekOf,
} from "@/lib/homepage/edition"

describe("weekly launch archives", () => {
  it("keeps a launch in its UTC Monday edition across year boundaries", () => {
    expect(weekOf(new Date("2027-01-03T23:59:59Z"))).toBe("2026-12-28")
    expect(editionEnd("2026-12-28").toISOString()).toBe(
      "2027-01-04T00:00:00.000Z",
    )
    expect(isEditionWeek("2027-01-04")).toBe(true)
    expect(isEditionWeek("2027-01-03")).toBe(false)
    expect(isEditionWeek("2026-02-30")).toBe(false)
  })

  it("pins pagination to the same archive when the current week changes", () => {
    expect(editionPath("2026-12-28")).toBe("/?week=2026-12-28")
    expect(editionPath("2026-12-28", 2)).toBe("/?week=2026-12-28&page=2")
  })
})
