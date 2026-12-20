import { expect, it, vi } from "vitest"
import { shortlist, resolveMatches } from "@/lib/server/productMatches"
import { pricingSignals, resolvePricing } from "@/lib/server/productPricing"
vi.mock("server-only", () => ({}))
vi.mock("@/lib/prisma", () => ({ default: {} }))

it("bounds candidates, excludes the same site and rejects invented, duplicate and self references", () => {
  const rows = Array.from({ length: 10000 }, (_, i) => ({
    id: `db-${i}`,
    name: `Tool ${i}`,
    websiteUrl: `https://tool${i}.com`,
    description: "x".repeat(500),
  }))
  const matches = shortlist(rows, rows, "www.tool0.com")
  expect(matches.categories).toHaveLength(40)
  expect(matches.alternatives).toHaveLength(10)
  expect(matches.alternatives[0].name).toBe("Tool 1")
  expect(matches.alternatives[0].description).toHaveLength(120)
  expect(
    resolveMatches(
      matches,
      {
        categoryNames: ["tool 2", "Tool", "Tool 2", "Tool 1"],
        alternativeIds: ["a1", "a2", "a2", "a11", "db-9"],
      },
      "Tool 1",
    ),
  ).toEqual({
    categoryIds: ["db-2", "db-1"],
    categoryNames: ["Tool 2", "Tool 1"],
    alternativeIds: ["db-2"],
  })
})
it.each([
  ["14-day free trial, then $19/month", "subscription", 1900, "USD"],
  ["Free forever. Pro €9,95 per month", "freemium", 995, "EUR"],
  ["Pay once £1,299.95", "one_time", 129995, "GBP"],
  ["Lifetime 1.249,50 EUR", "one_time", 124950, "EUR"],
  ["$15 CAD monthly", "subscription", 1500, "CAD"],
  ["CAD $20/month", "subscription", 2000, "CAD"],
  ["CAD 25 monthly", "subscription", 2500, "CAD"],
  ["₹1,499/year", "subscription", 149900, "INR"],
  ["¥2,000 one-time", "one_time", 200000, "JPY"],
] as const)(
  "resolves price and currency from the same evidence: %s",
  (text, model, cents, currencyCode) => {
    expect(resolvePricing(pricingSignals([text]), model, "p1")).toEqual({
      pricingModel: model,
      startingPriceCents: cents,
      currencyCode,
    })
  },
)
it("keeps the chosen price paired with currency and ignores invalid references", () => {
  const signals = pricingSignals([
    "Free plan $0. Paid plans £9.99 per month or $15 monthly",
  ])
  expect(resolvePricing(signals, "freemium", "p2")).toEqual({
    pricingModel: "freemium",
    startingPriceCents: 1500,
    currencyCode: "USD",
  })
  expect(resolvePricing(signals, "subscription", "p3")).toEqual({})
  expect(resolvePricing(signals, "one_time", "p1")).toEqual({})
  expect(
    resolvePricing(pricingSignals(["Free trial then $9/mo"]), "free", null),
  ).toEqual({})
  expect(
    resolvePricing(
      pricingSignals(["Contact sales for a quote"]),
      "custom",
      "p1",
    ),
  ).toEqual({ pricingModel: "custom" })
  expect(pricingSignals(["Monthly ¥99.50"]).prices).toHaveLength(0)
})
