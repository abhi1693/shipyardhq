import { describe, expect, it } from "vitest"

import { normalizeProductAutofill } from "@/lib/productWizard/autofill"

describe("normalizeProductAutofill", () => {
  it("preserves a 500-word Markdown draft through autofill", () => {
    const paragraph =
      "We review the **schedule** before opening class bookings each morning."
    const description = [
      paragraph,
      "### Booking",
      Array(48).fill(paragraph).join(" "),
      "Each lesson starts with an overview of weekly activities.",
    ].join("\n\n")
    expect(
      normalizeProductAutofill({ description }).suggestion.description,
    ).toBe(description)
  })
  it("keeps imported SEO fields concise and directory-safe", () => {
    const result = normalizeProductAutofill({
      tagline:
        "A very specific customer support automation workspace for SaaS teams that need triage, routing, analytics, integrations, and more detail than the tagline field should keep",
      description: `# SupportOps AI

SupportOps AI is a customer support automation workspace for SaaS teams that need ticket triage, routing, and response analytics.

${"It adds more context. ".repeat(300)}`,
      keywords: [
        "software",
        "#Customer Support",
        "AI ticket routing",
        "productivity",
        "help desk analytics",
        "AI ticket routing",
        "customer support automation platform with many extra words",
        "SaaS support",
        "triage workflows",
      ],
    })

    expect(result.suggestion.tagline?.length).toBeLessThanOrEqual(110)
    expect(result.suggestion.description).toContain("## SupportOps AI")
    expect(result.suggestion.description).not.toMatch(/(^|\n)#(?!#)/)
    expect(result.suggestion.description?.length).toBeLessThanOrEqual(4800)
    expect(result.suggestion.keywords).toEqual([
      "customer support",
      "ai ticket routing",
      "help desk analytics",
      "saas support",
      "triage workflows",
    ])
  })
})

it("drops incompatible platforms and keywords too long for the submission form", () => {
  const { suggestion } = normalizeProductAutofill({
    productType: "mobile_app",
    platforms: ["ios", "linux", "web", "android"],
    keywords: ["extremely long scheduling application", "booking calendar"],
  })
  expect(suggestion.platforms).toEqual(["ios", "android"])
  expect(suggestion.keywords).toEqual(["booking calendar"])
})
