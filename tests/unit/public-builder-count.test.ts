import { describe, expect, it } from "vitest"

import {
  formatPublicBuilderCountMessage,
  resolvePublicBuilderCount,
} from "@/lib/publicBuilderCount"

describe("public builder count", () => {
  it.each([0, -1, NaN])("avoids invented counts for %s", (value) => {
    expect(formatPublicBuilderCountMessage(value)).toBe(
      "Join builders launching in public",
    )
  })

  it("reports counts below the former floor", () => {
    expect(resolvePublicBuilderCount(1500)).toBe(1500)
    expect(formatPublicBuilderCountMessage(1500)).toBe(
      "Join 1,500 builders launching in public",
    )
  })

  it("preserves the exact live count", () => {
    expect(resolvePublicBuilderCount(1899)).toBe(1899)
    expect(formatPublicBuilderCountMessage(1899)).toBe(
      "Join 1,899 builders launching in public",
    )
  })
})
