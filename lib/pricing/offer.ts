import {
  CATEGORY_SPONSOR_FEATURE_KEY,
  CATEGORY_SPONSOR_PLAN_SLUG,
  TAG_SPONSOR_FEATURE_KEY,
  TAG_SPONSOR_PLAN_SLUG,
  FEATURED_PARTNER_POSITIONS,
  HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY,
  isStandalonePlacementPlan,
  HERO_WEEKLY_SPOT_FEATURE_KEY,
  WEEKLY_SPONSOR_PLAN_SLUG,
  placementSlug,
} from "@/lib/constants"

export const PRICING_PLAN_TYPES = ["one_time_price", "recurring_price"] as const

export type PricingPlanType = (typeof PRICING_PLAN_TYPES)[number]

type OfferFeature = {
  id: string
  key: string
  name: string
  displayName?: string | null
  enabled: boolean
}

export type OfferPlan = {
  id: string
  name: string
  slug?: string
  type: PricingPlanType
  price: number
  discount?: number | null
  boostForDays?: number | null
  isDefault?: boolean
  features: OfferFeature[]
}

export type PricingOfferItem = {
  placement?: "Standard" | "Sponsored" | "Priority"
  id: string
  label: string
}

const PRO_PLAN_PATTERN = /\bpro\b|enterprise|max/i
const FEATURED_PLAN_PATTERN = /featured/i
const SPOTLIGHT_PLAN_PATTERN = /spotlight/i

const OMITTED_FEATURE_KEYS = new Set(["featured", "backlink"])

const FEATURE_COPY: Record<string, string> = {
  "analytics.basic": "Views, visits & traffic trends in your dashboard",
  "analytics.advanced": "AI crawler, device, browser & location insights",
  "product.sitemap": "Included in Shipyard’s product sitemap",
  "product.aiSearchReady": "AI-search ready badge + dedicated Markdown profile",
  priorityPlacement:
    "Priority position in Browse, alternatives, platform, pricing-model & product-type results",
  sponsoredProducts: "Sponsored card in the homepage launch feed",
  partnerSpotlight:
    "Partner Spotlight eligibility in the sitewide bar and product, leaderboard & directory sponsor panels",
  [HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY]:
    "Featured partner card in the homepage launch grid",
  [HERO_WEEKLY_SPOT_FEATURE_KEY]:
    "Weekly sponsor card on the homepage and Guides, with the lead spot also shown on Browse",
  homepageLaunch: "Launch of the Day homepage slot eligibility",
}

const STANDARD_LISTING_BENEFITS: [string, string][] = [
  ["product-page", "Public Shipyard product page"],
  ["website-link", "Direct website link with aggregate click tracking"],
  ["sponsoredProducts", "Standard card in the homepage launch feed"],
  [
    "priorityPlacement",
    "Standard listing in Browse and matching directory results",
  ],
  ["product.sitemap", FEATURE_COPY["product.sitemap"]],
]

export function isFreeOfferPlan(plan: OfferPlan) {
  return plan.price <= 0
}

export function isProOfferPlan(plan: OfferPlan) {
  return PRO_PLAN_PATTERN.test(`${plan.name} ${plan.slug ?? ""}`)
}

export function getWeeklySponsorOffer<T extends OfferPlan>(plans: T[]) {
  const eligiblePlans = plans.filter((plan) =>
    plan.features.some(
      (feature) =>
        feature.key === HERO_WEEKLY_SPOT_FEATURE_KEY && feature.enabled,
    ),
  )
  const plan =
    eligiblePlans.find((p) => p.slug === WEEKLY_SPONSOR_PLAN_SLUG) ??
    eligiblePlans.find(
      (p) => placementSlug(p.slug ?? "") === WEEKLY_SPONSOR_PLAN_SLUG,
    )
  return {
    plan,
    price: plan ? formatPricingOfferPrice(getDiscountedPriceCents(plan)) : null,
    includedInPro: eligiblePlans.some(isProOfferPlan),
  }
}

export function getFeaturedPartnerOffers<T extends OfferPlan>(plans: T[]) {
  const eligible = plans.filter((p) =>
    p.features.some(
      (f) => f.enabled && f.key === HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY,
    ),
  )
  const pro =
    eligible.find((p) => isProOfferPlan(p) && p.type === "one_time_price") ??
    eligible.find(isProOfferPlan)
  const positions = FEATURED_PARTNER_POSITIONS.map(({ after, slug }) => {
    const plan =
      eligible.find((p) => p.slug === slug && p.price > 0) ??
      eligible.find((p) => placementSlug(p.slug ?? "") === slug && p.price > 0)
    return {
      after,
      slug,
      plan,
      price: plan
        ? formatPricingOfferPrice(getDiscountedPriceCents(plan))
        : null,
    }
  })
  return { positions, pro }
}

export function getCategorySponsorOffer<T extends OfferPlan>(plans: T[]) {
  return getDirectorySponsorOffer(
    plans,
    CATEGORY_SPONSOR_FEATURE_KEY,
    CATEGORY_SPONSOR_PLAN_SLUG,
  )
}

export function getTagSponsorOffer<T extends OfferPlan>(plans: T[]) {
  return getDirectorySponsorOffer(
    plans,
    TAG_SPONSOR_FEATURE_KEY,
    TAG_SPONSOR_PLAN_SLUG,
  )
}

function getDirectorySponsorOffer<T extends OfferPlan>(
  plans: T[],
  key: string,
  slug: string,
) {
  const eligible = plans.filter((plan) =>
    plan.features.some((feature) => feature.enabled && feature.key === key),
  )
  const standalone =
    eligible.find((plan) => plan.slug === slug) ??
    eligible.find((p) => placementSlug(p.slug ?? "") === slug)
  const includedPlans = eligible.filter(
    (plan) => !isStandalonePlacementPlan(plan.slug),
  )
  return {
    standalone,
    price: standalone
      ? formatPricingOfferPrice(getDiscountedPriceCents(standalone))
      : null,
    includedPlans,
  }
}

function compareMiddlePlans(a: OfferPlan, b: OfferPlan) {
  const aFeatured = FEATURED_PLAN_PATTERN.test(`${a.name} ${a.slug ?? ""}`)
  const bFeatured = FEATURED_PLAN_PATTERN.test(`${b.name} ${b.slug ?? ""}`)
  if (aFeatured !== bFeatured) return aFeatured ? -1 : 1

  const aSpotlight = SPOTLIGHT_PLAN_PATTERN.test(`${a.name} ${a.slug ?? ""}`)
  const bSpotlight = SPOTLIGHT_PLAN_PATTERN.test(`${b.name} ${b.slug ?? ""}`)
  if (aSpotlight !== bSpotlight) return aSpotlight ? -1 : 1

  const aDurationDistance = Math.abs((a.boostForDays ?? 14) - 14)
  const bDurationDistance = Math.abs((b.boostForDays ?? 14) - 14)
  if (aDurationDistance !== bDurationDistance) {
    return aDurationDistance - bDurationDistance
  }

  return a.price - b.price || a.name.localeCompare(b.name)
}

function chooseFreePlan(plans: OfferPlan[]) {
  return [...plans]
    .filter(isFreeOfferPlan)
    .sort(
      (a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)),
    )[0]
}

function chooseMiddlePlan(plans: OfferPlan[]) {
  return [...plans]
    .filter(
      (plan) =>
        !isFreeOfferPlan(plan) &&
        !isProOfferPlan(plan) &&
        !isStandalonePlacementPlan(plan.slug),
    )
    .sort(compareMiddlePlans)[0]
}

function chooseProPlan(plans: OfferPlan[]) {
  return [...plans]
    .filter((plan) => !isFreeOfferPlan(plan) && isProOfferPlan(plan))
    .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))[0]
}

export function resolveInitialPricingPlanType(
  plans: OfferPlan[],
): PricingPlanType {
  const paidPlans = plans.filter((plan) => !isFreeOfferPlan(plan))

  if (paidPlans.some((plan) => plan.type === "one_time_price")) {
    return "one_time_price"
  }

  if (paidPlans.some((plan) => plan.type === "recurring_price")) {
    return "recurring_price"
  }

  return "one_time_price"
}

export function selectPricingOfferPlans<T extends OfferPlan>(
  plans: T[],
  selectedType: PricingPlanType,
): T[] {
  const freePlan = chooseFreePlan(plans) as T | undefined
  const paidPlans = plans.filter(
    (plan) => !isFreeOfferPlan(plan) && plan.type === selectedType,
  )
  const middlePlan = chooseMiddlePlan(paidPlans) as T | undefined
  const proPlan = chooseProPlan(paidPlans) as T | undefined

  return [freePlan, middlePlan, proPlan].filter((plan): plan is T =>
    Boolean(plan),
  )
}

export function resolveRecommendedPlanId(plans: OfferPlan[]) {
  return chooseMiddlePlan(plans)?.id ?? chooseProPlan(plans)?.id
}

export function getDiscountedPriceCents(
  plan: Pick<OfferPlan, "price" | "discount">,
) {
  const discount = Math.min(Math.max(plan.discount ?? 0, 0), 100)

  if (discount <= 0 || discount >= 100) return plan.price
  return Math.round(plan.price * (1 - discount / 100))
}

export function formatPricingOfferPrice(cents: number) {
  const usesCents = Math.abs(cents) % 100 !== 0

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: usesCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

export function getPricingPlanCtaLabel(plan: OfferPlan) {
  if (isFreeOfferPlan(plan)) return "Launch free"

  const duration = Math.max(1, Math.round(plan.boostForDays ?? 1))
  const price = formatPricingOfferPrice(getDiscountedPriceCents(plan))

  if (isProOfferPlan(plan)) {
    return `Get ${duration} days + advanced insights — ${price}`
  }

  return `Boost my launch for ${duration} day${duration === 1 ? "" : "s"} — ${price}`
}

export function getPricingPlanDescription(plan: OfferPlan) {
  if (isFreeOfferPlan(plan)) {
    return "Publish a permanent listing and start measuring discovery."
  }

  const duration = Math.max(1, Math.round(plan.boostForDays ?? 1))
  if (isProOfferPlan(plan)) {
    return `${duration} days of maximum reach with deeper attribution.`
  }

  return `${duration} days of focused visibility across Shipyard discovery.`
}

function enabledFeatureItems(plan: OfferPlan): PricingOfferItem[] {
  const items = plan.features
    .filter(
      (feature) => feature.enabled && !OMITTED_FEATURE_KEYS.has(feature.key),
    )
    .map((feature) => ({
      id: feature.key,
      label: FEATURE_COPY[feature.key] ?? (feature.displayName || feature.name),
    }))
  if (plan.slug === "pro" || plan.slug === "pro-recurring") {
    items.push({
      id: "founderBlog",
      label:
        plan.slug === "pro"
          ? "One AI-assisted founder article, subject to review"
          : "One AI-assisted founder article per billing cycle, subject to review",
    })
  }
  return items
}

export function getPricingPlanBenefits(plan: OfferPlan): PricingOfferItem[] {
  if (isStandalonePlacementPlan(plan.slug)) return enabledFeatureItems(plan)
  const benefits = new Map(STANDARD_LISTING_BENEFITS)
  for (const { id, label } of enabledFeatureItems(plan)) {
    if (id === "analytics.advanced") {
      benefits.set("analytics.basic", FEATURE_COPY["analytics.basic"])
    }
    if (id === "priorityPlacement") {
      benefits.set("sponsoredProducts", FEATURE_COPY.sponsoredProducts)
    }
    benefits.set(id, label)
  }
  return Array.from(benefits, ([id, label]): PricingOfferItem => {
    if (id === "priorityPlacement" || id === "sponsoredProducts") {
      const upgrade = id === "priorityPlacement" ? "Priority" : "Sponsored"
      return {
        id,
        label,
        placement: label === FEATURE_COPY[id] ? upgrade : "Standard",
      }
    }
    return { id, label }
  })
}

export function getPricingUpgradeHighlights(
  plan: OfferPlan,
  displayedPlans: OfferPlan[],
) {
  if (isFreeOfferPlan(plan)) return getPricingPlanBenefits(plan)
  const baseline = isProOfferPlan(plan)
    ? chooseMiddlePlan(displayedPlans)
    : chooseFreePlan(displayedPlans)
  const baselineKeys = new Set(
    baseline && enabledFeatureItems(baseline).map((item) => item.id),
  )
  return enabledFeatureItems(plan).filter((item) => !baselineKeys.has(item.id))
}
