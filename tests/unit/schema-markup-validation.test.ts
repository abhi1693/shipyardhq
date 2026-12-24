import { describe, expect, it } from "vitest"

import { generateSoftwareApplicationSchema } from "@/lib/tools/generators"
import {
  isNonnegativePrice,
  validateSchemaValues,
  validateSoftwareApplicationValues,
  type SchemaType,
} from "@/lib/tools/schema-markup-validation"

const base = {
  name: "Example",
  description: "Visible description",
  url: "https://example.com/page",
  image: "",
  secondary: "2026-12-24T10:00:00+05:30",
  tertiary: "123 Main Street",
  items: "https://example.com/profile",
  currency: "USD",
  availability: "unspecified",
  attendanceMode: "online",
  location: "https://example.com/meeting",
  employmentType: "unspecified",
}

describe("schema markup readiness", () => {
  it("requires explicit and valid product offer facts", () => {
    expect(
      validateSchemaValues("Product", { ...base, items: "free" }).items,
    ).toBeDefined()
    expect(
      validateSchemaValues("Product", { ...base, items: "-1" }).items,
    ).toBeDefined()
    expect(
      validateSchemaValues("Product", { ...base, items: "0", currency: "" })
        .currency,
    ).toBeDefined()
    expect(
      validateSchemaValues("Product", { ...base, items: "0", currency: "USD" }),
    ).toEqual({})
  })

  it("requires an event date, attendance mode, and a separate valid online location", () => {
    const incomplete = validateSchemaValues("Event", {
      ...base,
      secondary: "",
      attendanceMode: "unspecified",
      location: "",
    })
    expect(incomplete).toHaveProperty("secondary")
    expect(incomplete).toHaveProperty("attendanceMode")
    expect(incomplete).toHaveProperty("location")
    expect(
      validateSchemaValues("Event", { ...base, location: "not a URL" }),
    ).toHaveProperty("location")
    expect(validateSchemaValues("Event", base)).toEqual({})
  })

  it("requires a full job posting without assuming full-time work", () => {
    const issues = validateSchemaValues("JobPosting", {
      ...base,
      description: "",
      secondary: "",
      items: "",
      location: "",
    })
    expect(Object.keys(issues)).toEqual(
      expect.arrayContaining(["description", "secondary", "items", "location"]),
    )
    expect(validateSchemaValues("JobPosting", base)).toEqual({})
  })

  it("rejects incomplete FAQ and breadcrumb rows rather than silently dropping them", () => {
    expect(
      validateSchemaValues("FAQPage", {
        ...base,
        items: "Question without answer",
      }),
    ).toHaveProperty("items")
    expect(
      validateSchemaValues("FAQPage", { ...base, items: "Question | Answer" }),
    ).toEqual({})
    expect(
      validateSchemaValues("BreadcrumbList", { ...base, items: "Home | /" }),
    ).toHaveProperty("items")
    expect(
      validateSchemaValues("BreadcrumbList", {
        ...base,
        items: "Home | https://example.com",
      }),
    ).toEqual({})
  })

  it("checks required fields for the remaining templates", () => {
    const cases: [SchemaType, string][] = [
      ["Organization", "url"],
      ["Article", "secondary"],
      ["HowTo", "items"],
      ["LocalBusiness", "tertiary"],
    ]
    for (const [type, field] of cases) {
      expect(
        validateSchemaValues(type, { ...base, [field]: "" }),
      ).toHaveProperty(field)
      expect(validateSchemaValues(type, base)).toEqual({})
    }
  })

  it("requires a nonnegative software price, currency, and valid URLs", () => {
    const software = {
      name: "Example",
      description: "Example app",
      url: "https://example.com/app",
      imageUrl: "",
      operatingSystem: "Web",
      price: "0",
      currency: "USD",
    }
    expect(validateSoftwareApplicationValues(software)).toEqual({})
    expect(
      validateSoftwareApplicationValues({ ...software, price: "" }),
    ).toHaveProperty("price")
    expect(
      validateSoftwareApplicationValues({ ...software, price: "-1" }),
    ).toHaveProperty("price")
    expect(
      validateSoftwareApplicationValues({ ...software, currency: "" }),
    ).toHaveProperty("currency")
    expect(
      validateSoftwareApplicationValues({
        ...software,
        url: "javascript:alert(1)",
      }),
    ).toHaveProperty("url")
    expect(isNonnegativePrice("0")).toBe(true)
    expect(isNonnegativePrice("0.001")).toBe(false)
    expect(isNonnegativePrice("Infinity")).toBe(false)
    expect(
      JSON.parse(
        generateSoftwareApplicationSchema({
          ...software,
          price: "-1",
          applicationCategory: "BusinessApplication",
        }),
      ),
    ).not.toHaveProperty("offers")
  })
})
