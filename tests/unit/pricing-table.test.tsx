import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it } from "vitest"

import type { PublicPlan } from "@/actions/public/plans/actions"
import { PricingTable } from "@/components/organisms/PricingTable"

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const ALL_FEATURE_KEYS = [
  "analytics.basic",
  "analytics.advanced",
  "backlink",
  "featured",
  "homepageLaunch",
  "partnerSpotlight",
  "priorityPlacement",
  "product.aiSearchReady",
  "product.sitemap",
  "sponsoredProducts",
] as const

function buildPlan({
  name,
  slug,
  type,
  price,
  boostForDays,
  enabledFeatureKeys,
  isDefault = false,
  priceSuffix,
}: {
  name: string
  slug: string
  type: PublicPlan["type"]
  price: number
  boostForDays: number
  enabledFeatureKeys: string[]
  isDefault?: boolean
  priceSuffix?: string
}): PublicPlan {
  const enabled = new Set(enabledFeatureKeys)

  return {
    id: slug,
    name,
    slug,
    description: null,
    type,
    price,
    discount: null,
    boostForDays,
    isDefault,
    externalId: price > 0 ? `external-${slug}` : null,
    paymentFrequencyCount: undefined,
    paymentFrequencyInterval: undefined,
    subscriptionPeriodCount: undefined,
    subscriptionPeriodInterval: undefined,
    priceSuffix,
    productCount: 0,
    features: ALL_FEATURE_KEYS.map((key) => ({
      id: `${slug}-${key}`,
      key,
      name: key,
      displayName: key,
      description: key,
      enabled: enabled.has(key),
      isExperimental: false,
    })),
  }
}

const freeFeatures = ["analytics.basic", "product.sitemap"]
const featuredFeatures = [
  ...freeFeatures,
  "backlink",
  "featured",
  "priorityPlacement",
  "sponsoredProducts",
]
const proFeatures = [
  ...featuredFeatures,
  "analytics.advanced",
  "homepageLaunch",
  "partnerSpotlight",
  "product.aiSearchReady",
]

const productionPlans: PublicPlan[] = [
  buildPlan({
    name: "Free",
    slug: "free",
    type: "one_time_price",
    price: 0,
    boostForDays: 1,
    enabledFeatureKeys: freeFeatures,
    isDefault: true,
  }),
  buildPlan({
    name: "Spotlight",
    slug: "spotlight",
    type: "one_time_price",
    price: 499,
    boostForDays: 7,
    enabledFeatureKeys: [
      ...freeFeatures,
      "backlink",
      "featured",
      "sponsoredProducts",
    ],
  }),
  buildPlan({
    name: "Featured",
    slug: "featured",
    type: "one_time_price",
    price: 999,
    boostForDays: 14,
    enabledFeatureKeys: featuredFeatures,
  }),
  buildPlan({
    name: "Featured",
    slug: "featured-recurring",
    type: "recurring_price",
    price: 899,
    boostForDays: 14,
    enabledFeatureKeys: featuredFeatures,
    priceSuffix: "per 14 days",
  }),
  buildPlan({
    name: "Pro",
    slug: "pro",
    type: "one_time_price",
    price: 2499,
    boostForDays: 30,
    enabledFeatureKeys: proFeatures,
  }),
  buildPlan({
    name: "Pro",
    slug: "pro-recurring",
    type: "recurring_price",
    price: 2499,
    boostForDays: 30,
    enabledFeatureKeys: proFeatures.filter(
      (key) => key !== "product.aiSearchReady",
    ),
    priceSuffix: "per month",
  }),
]

describe("PricingTable", () => {
  let root: Root | null = null
  let container: HTMLDivElement | null = null

  afterEach(() => {
    if (root) {
      act(() => root?.unmount())
    }
    container?.remove()
    root = null
    container = null
  })

  it("wires the production catalog into the three-tier offer", () => {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)

    act(() => {
      root?.render(
        <PricingTable
          plans={productionPlans}
          showTypeToggle
          cardVariant="placement"
          disableSectionWrapper
        />,
      )
    })

    const [oneTime, recurring] = container.querySelectorAll<HTMLButtonElement>(
      "button[aria-pressed]",
    )
    expect(oneTime).toHaveAttribute("aria-pressed", "true")
    expect(recurring).toHaveAttribute("aria-pressed", "false")
    expect(container).not.toHaveTextContent("Spotlight plan")

    function checkCards(recurringBilling: boolean) {
      const cards = container!.querySelectorAll('[data-slot="card"]')
      expect(cards).toHaveLength(3)
      const [free, featured, pro] = cards
      expect(free.querySelector("a")).toHaveAttribute(
        "href",
        "/member/products/add",
      )
      expect(featured).toHaveTextContent(recurringBilling ? "$8.99" : "$9.99")
      expect(featured.querySelector("a")).toHaveAttribute(
        "href",
        `/member/products?planId=featured${recurringBilling ? "-recurring" : ""}`,
      )
      expect(pro.querySelector("a")).toHaveAttribute(
        "href",
        `/member/products?planId=pro${recurringBilling ? "-recurring" : ""}`,
      )
      expect(container!.querySelectorAll(".plan-disclosure")).toHaveLength(0)
      const comparison = container!.querySelector("table")!
      const rows = Array.from(comparison.rows)
      function valuesFor(label: string) {
        const row = rows.find((row) => row.cells[0].textContent === label)
        return (
          row &&
          Array.from(row.cells)
            .slice(1)
            .map((cell) => cell.textContent)
        )
      }
      expect(valuesFor("Homepage launch feed")).toEqual([
        "Standard",
        "Sponsored",
        "Sponsored",
      ])
      expect(valuesFor("Browse and directory results")).toEqual([
        "Standard",
        "Priority",
        "Priority",
      ])
      expect(valuesFor("Sitewide Partner Spotlight eligibility")).toEqual([
        "Not included",
        "Not included",
        "Included",
      ])
      expect(valuesFor("AI-search badge and Markdown profile")).toEqual(
        recurringBilling
          ? undefined
          : ["Not included", "Not included", "Included"],
      )
      expect(valuesFor("Public product page")).toBeUndefined()
      const proOnly = Array.from(
        container!.querySelectorAll(".comparison-tier"),
      ).find((group) => group.querySelector("h4")?.textContent === "Pro only")
      expect(proOnly).toHaveTextContent(
        "Sitewide Partner Spotlight eligibility",
      )
      if (recurringBilling)
        expect(proOnly).not.toHaveTextContent("Markdown profile")
      else
        expect(proOnly).toHaveTextContent(
          "AI-search badge and Markdown profile",
        )
      const shared = container!.querySelector(".comparison-shared")
      expect(shared).toHaveTextContent("Public product page")
      expect(shared).toHaveTextContent("Website link with click tracking")
      expect(shared).toHaveTextContent("Product sitemap inclusion")
      expect(shared).toHaveTextContent("Views, visits, and traffic trends")
    }
    checkCards(false)
    act(() => recurring.click())
    expect(recurring).toHaveAttribute("aria-pressed", "true")
    expect(container).toHaveTextContent("Subscriptions renew until you cancel")
    checkCards(true)
  })
})
