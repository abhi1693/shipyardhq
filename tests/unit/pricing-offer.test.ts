import { describe, expect, it } from "vitest"

import {
  getDiscountedPriceCents,
  getCategorySponsorOffer,
  getWeeklySponsorOffer,
  getFeaturedPartnerOffers,
  getPricingPlanBenefits,
  getPricingUpgradeHighlights,
  getPricingPlanCtaLabel,
  resolveInitialPricingPlanType,
  resolveRecommendedPlanId,
  selectPricingOfferPlans,
  type OfferPlan,
  type PricingPlanType,
} from "@/lib/pricing/offer"

function buildPlan({
  name,
  type,
  price,
  boostForDays,
  featureKeys = [],
  ...overrides
}: {
  name: string
  type: PricingPlanType
  price: number
  boostForDays: number
  featureKeys?: string[]
} & Partial<OfferPlan>): OfferPlan {
  const slug = overrides.slug ?? name.toLowerCase().replace(/ /g, "-")

  return {
    id: overrides.id ?? `${slug}-${type}`,
    name,
    slug,
    type,
    price,
    boostForDays,
    discount: overrides.discount ?? null,
    isDefault: overrides.isDefault ?? false,
    features: featureKeys.map((key) => ({
      id: `${slug}-${key}`,
      key,
      name: key,
      displayName: key,
      enabled: true,
    })),
  }
}

const free = buildPlan({
  name: "Free",
  type: "one_time_price",
  price: 0,
  boostForDays: 1,
  isDefault: true,
  featureKeys: ["analytics.basic", "product.sitemap"],
})
const spotlight = buildPlan({
  name: "Spotlight",
  type: "one_time_price",
  price: 499,
  boostForDays: 7,
  featureKeys: ["analytics.basic", "product.sitemap", "sponsoredProducts"],
})
const featured = buildPlan({
  name: "Featured",
  type: "one_time_price",
  price: 999,
  boostForDays: 14,
  featureKeys: [
    "analytics.basic",
    "product.sitemap",
    "backlink",
    "featured",
    "priorityPlacement",
    "sponsoredProducts",
  ],
})
const featuredRecurring = buildPlan({
  name: "Featured",
  slug: "featured-recurring",
  type: "recurring_price",
  price: 899,
  boostForDays: 14,
  featureKeys: featured.features.map((feature) => feature.key),
})
const pro = buildPlan({
  name: "Pro",
  type: "one_time_price",
  price: 2499,
  boostForDays: 30,
  featureKeys: [
    ...featured.features.map((feature) => feature.key),
    "analytics.advanced",
    "product.aiSearchReady",
    "partnerSpotlight",
    "homepageLaunch",
  ],
})
const proRecurring = buildPlan({
  name: "Pro",
  slug: "pro-recurring",
  type: "recurring_price",
  price: 2499,
  boostForDays: 30,
  featureKeys: pro.features.map((feature) => feature.key),
})

describe("pricing offer packaging", () => {
  it("requires the category feature on standalone and bundled offers", () => {
    const standalone = buildPlan({
      name: "Category sponsor",
      type: "one_time_price",
      price: 1500,
      boostForDays: 7,
      featureKeys: ["categorySponsor"],
    })
    const bundled = {
      ...pro,
      features: [...pro.features, ...standalone.features],
    }
    const disabled = {
      ...standalone,
      features: standalone.features.map((f) => ({ ...f, enabled: false })),
    }
    expect(
      getCategorySponsorOffer([disabled, featured]).standalone,
    ).toBeUndefined()
    const plans = [free, standalone, featured, bundled]
    expect(getCategorySponsorOffer(plans)).toEqual({
      standalone,
      price: "$15",
      includedPlans: [bundled],
    })
    expect(selectPricingOfferPlans(plans, "one_time_price")).toEqual([
      free,
      featured,
      bundled,
    ])
  })

  it("keeps the standalone weekly subscription separate from the launch tiers", () => {
    const weekly = buildPlan({
      name: "Weekly sponsorship",
      slug: "weekly-sponsor",
      type: "recurring_price",
      price: 4900,
      boostForDays: 7,
      featureKeys: ["heroWeeklySpot"],
    })
    const weeklyPro = {
      ...proRecurring,
      features: [...proRecurring.features, ...weekly.features],
    }
    const plans = [free, weekly, weeklyPro]
    expect(getWeeklySponsorOffer(plans)).toEqual({
      plan: weekly,
      price: "$49",
      includedInPro: true,
    })
    expect(selectPricingOfferPlans(plans, "recurring_price")).toEqual([
      free,
      weeklyPro,
    ])
    expect(resolveRecommendedPlanId(plans)).toBe(proRecurring.id)
    expect(getPricingPlanBenefits(weekly).map((item) => item.label)).toEqual([
      "Weekly sponsor card on the homepage and Guides, with the lead spot also shown on Browse",
    ])
  })

  it("offers the seven-day grid placements independently of the launch tiers and weekly hero", () => {
    const standalone = buildPlan({
      name: "Featured partner",
      type: "one_time_price",
      price: 2499,
      boostForDays: 7,
      featureKeys: ["homepageFeaturedPartner"],
    })
    const eligiblePro = {
      ...pro,
      features: [...pro.features, ...standalone.features],
    }
    const plans = [free, standalone, eligiblePro]
    const offers = getFeaturedPartnerOffers(plans)
    expect(offers.pro).toBe(eligiblePro)
    expect(offers.positions[0]).toMatchObject({
      plan: standalone,
      price: "$24.99",
      after: 4,
    })
    expect(
      offers.positions.slice(1).every((slot) => !slot.plan && !slot.price),
    ).toBe(true)
    expect(getFeaturedPartnerOffers([pro]).pro).toBeUndefined()
    expect(getWeeklySponsorOffer([standalone]).plan).toBeUndefined()
    expect(selectPricingOfferPlans(plans, "one_time_price")).toEqual([
      free,
      eligiblePro,
    ])
    expect(resolveRecommendedPlanId(plans)).toBe(pro.id)
    expect(
      getPricingPlanBenefits(standalone).map((item) => item.label),
    ).toEqual(["Featured partner card in the homepage launch grid"])
  })

  it("defaults to a paid one-time offer when both cadences exist", () => {
    expect(
      resolveInitialPricingPlanType([
        free,
        featuredRecurring,
        proRecurring,
        featured,
        pro,
      ]),
    ).toBe("one_time_price")
  })

  it("falls back to recurring when it is the only paid cadence", () => {
    expect(
      resolveInitialPricingPlanType([free, featuredRecurring, proRecurring]),
    ).toBe("recurring_price")
  })

  it("shows Free, the 14-day Featured offer, and Pro together", () => {
    const selected = selectPricingOfferPlans(
      [free, spotlight, featured, pro, featuredRecurring, proRecurring],
      "one_time_price",
    )

    expect(selected.map((plan) => plan.name)).toEqual([
      "Free",
      "Featured",
      "Pro",
    ])
    expect(selected).not.toContain(spotlight)
  })

  it("uses Spotlight as the middle-tier fallback", () => {
    const selected = selectPricingOfferPlans(
      [free, spotlight, pro],
      "one_time_price",
    )

    expect(selected.map((plan) => plan.name)).toEqual([
      "Free",
      "Spotlight",
      "Pro",
    ])
    expect(resolveRecommendedPlanId(selected)).toBe(spotlight.id)
  })

  it("keeps Free beside the recurring paid plans", () => {
    const selected = selectPricingOfferPlans(
      [free, featured, pro, featuredRecurring, proRecurring],
      "recurring_price",
    )

    expect(selected).toEqual([free, featuredRecurring, proRecurring])
  })

  it("recommends Featured without making a popularity claim", () => {
    expect(resolveRecommendedPlanId([free, featured, pro])).toBe(featured.id)
    expect(resolveRecommendedPlanId([free])).toBeUndefined()
  })

  it("builds value-led CTAs from duration and charged price", () => {
    expect(getPricingPlanCtaLabel(free)).toBe("Launch free")
    expect(getPricingPlanCtaLabel(featured)).toBe(
      "Boost my launch for 14 days — $9.99",
    )
    expect(getPricingPlanCtaLabel(pro)).toBe(
      "Get 30 days + advanced insights — $24.99",
    )
    expect(getPricingPlanCtaLabel(spotlight)).toBe(
      "Boost my launch for 7 days — $4.99",
    )
  })

  it("uses the discounted price in the CTA", () => {
    const discountedFeatured = { ...featured, price: 2000, discount: 25 }

    expect(getDiscountedPriceCents(discountedFeatured)).toBe(1500)
    expect(getPricingPlanCtaLabel(discountedFeatured)).toBe(
      "Boost my launch for 14 days — $15",
    )
  })

  it("lists each plan’s benefits once, with the applicable placement on each surface", () => {
    const labels = (plan: OfferPlan) =>
      getPricingPlanBenefits(plan).map((item) => item.label)
    const shared = [
      "Public Shipyard product page",
      "Direct website link with aggregate click tracking",
      "Included in Shipyard’s product sitemap",
      "Views, visits & traffic trends in your dashboard",
    ]
    const standardHomepage = "Standard card in the homepage launch feed"
    const standardDirectory =
      "Standard listing in Browse and matching directory results"
    const sponsored = "Sponsored card in the homepage launch feed"
    const priority =
      "Priority position in Browse, alternatives, platform, pricing-model & product-type results"
    const advanced = [
      "AI crawler, device, browser & location insights",
      "AI-search ready badge + dedicated Markdown profile",
      "Launch of the Day homepage slot eligibility",
      "Partner Spotlight eligibility in the sitewide bar and product, leaderboard & directory sponsor panels",
    ]
    expect(labels(free).sort()).toEqual(
      [...shared, standardHomepage, standardDirectory].sort(),
    )
    expect(labels(spotlight).sort()).toEqual(
      [...shared, sponsored, standardDirectory].sort(),
    )
    for (const plan of [featured, featuredRecurring]) {
      expect(labels(plan).sort()).toEqual(
        [...shared, sponsored, priority].sort(),
      )
    }
    for (const plan of [pro, proRecurring]) {
      expect(labels(plan).sort()).toEqual(
        [
          ...shared,
          sponsored,
          priority,
          ...advanced,
          plan === pro
            ? "One AI-assisted founder article, subject to review"
            : "One AI-assisted founder article per billing cycle, subject to review",
        ].sort(),
      )
    }
  })

  it("includes basic analytics and homepage sponsorship when the higher entitlement supplies them", () => {
    const plan = buildPlan({
      name: "Launch",
      type: "one_time_price",
      price: 1800,
      boostForDays: 14,
      featureKeys: ["analytics.advanced", "priorityPlacement"],
    })
    const labels = getPricingPlanBenefits(plan).map((item) => item.label)
    expect(labels).toContain("Views, visits & traffic trends in your dashboard")
    expect(labels).toContain("Sponsored card in the homepage launch feed")
    expect(labels).not.toContain("Standard card in the homepage launch feed")
  })

  it("uses the selected plan’s enabled assignments, including custom benefits", () => {
    const plan = {
      ...proRecurring,
      features: [
        ...proRecurring.features.map((feature) => ({
          ...feature,
          enabled: feature.key !== "product.aiSearchReady",
        })),
        {
          id: "custom",
          key: "custom",
          name: "custom",
          displayName: "Maker workshop",
          enabled: true,
        },
      ],
    }
    const labels = getPricingPlanBenefits(plan).map((item) => item.label)
    expect(labels).toContain("Maker workshop")
    expect(labels).not.toContain(
      "AI-search ready badge + dedicated Markdown profile",
    )
  })

  it("keeps the member upgrade highlights focused on the additional benefits", () => {
    const plans = [free, featured, pro]
    expect(
      getPricingUpgradeHighlights(featured, plans).map((item) => item.id),
    ).toEqual(["priorityPlacement", "sponsoredProducts"])
    expect(
      getPricingUpgradeHighlights(pro, plans).map((item) => item.id),
    ).toEqual([
      "analytics.advanced",
      "product.aiSearchReady",
      "partnerSpotlight",
      "homepageLaunch",
      "founderBlog",
    ])
  })
})
