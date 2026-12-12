import type { PublicPlan } from "@/actions/public/plans/actions"
import { isStandalonePlacementPlan } from "@/lib/constants"
import { weeklySponsorSlots } from "@/lib/homepage/feed-constants"
import {
  formatPricingOfferPrice,
  isProOfferPlan,
  getDiscountedPriceCents,
  getCategorySponsorOffer,
  getTagSponsorOffer,
  getFeaturedPartnerOffers,
  getWeeklySponsorOffer,
} from "./offer"

export function planRate(plan: PublicPlan) {
  if (!plan.price) return "Free"
  return formatPricingOfferPrice(getDiscountedPriceCents(plan))
}

export function planTerm(plan: PublicPlan) {
  if (!plan.price) return "No payment required"
  if (plan.type === "recurring_price")
    return plan.priceSuffix?.replace(/^per /, "every ") || "Recurring"
  return `${plan.boostForDays} day${plan.boostForDays === 1 ? "" : "s"}`
}

export function launchOptions(plans: PublicPlan[], type: PublicPlan["type"]) {
  return plans
    .filter(
      (p) =>
        !isStandalonePlacementPlan(p.slug) &&
        (p.price === 0 ? p.isDefault : p.type === type && !!p.externalId),
    )
    .sort((a, b) => a.price - b.price)
}

export function sponsorOptions(plans: PublicPlan[]) {
  const weekly = getWeeklySponsorOffer(plans)
  const partners = getFeaturedPartnerOffers(plans)
  const category = getCategorySponsorOffer(plans)
  const tag = getTagSponsorOffer(plans)
  return [
    {
      kind: "weekly",
      title: "Weekly sponsor",
      plan: weekly.plan,
      details: `One of ${weeklySponsorSlots} cards on the homepage and in Guides. The lead card also appears on Browse.`,
      included: weekly.includedInPro ? ["Pro"] : [],
    },
    {
      kind: "category",
      title: "Category sponsor",
      plan: category.standalone,
      details: "A sidebar placement on a matching category page.",
      included: category.includedPlans.map((p) => p.name),
    },
    {
      kind: "tag",
      title: "Tag sponsor",
      plan: tag.standalone,
      details: "A sidebar placement on a page matching a product keyword.",
      included: tag.includedPlans.map((p) => p.name),
    },
    ...partners.positions.map(({ after, plan }) => ({
      kind: "partner",
      title: `After product ${after}`,
      plan,
      details: `Featured partner in the homepage feed after product ${after}.`,
      included: partners.pro ? ["Pro"] : [],
    })),
  ] as const
}

const summaries: Record<string, string> = {
  sponsoredProducts: "Sponsored card in the homepage feed",
  priorityPlacement: "Priority in Browse and alternatives",
  "analytics.basic": "Track page visits and website clicks",
  "analytics.advanced": "See device, location and AI crawler insights",
  "product.aiSearchReady": "AI search badge and Markdown profile",
  partnerSpotlight: "Partner Spotlight eligibility across Shipyard",
  homepageFeaturedPartner: "Choose a featured partner position",
  homepageLaunch: "Launch of the Day eligibility",
  heroWeeklySpot: "Choose a weekly sponsor card",
  categorySponsor: "Choose a category to sponsor",
  tagSponsor: "Choose a tag to sponsor",
}
export function comparisonBase(plan: PublicPlan, options: PublicPlan[]) {
  if (!plan.price) return
  return options.findLast(
    (other) =>
      other.price < plan.price &&
      (other.isDefault || (isProOfferPlan(plan) && !isProOfferPlan(other))) &&
      other.features.every(
        (feature) =>
          !feature.enabled ||
          plan.features.some((f) => f.key === feature.key && f.enabled),
      ),
  )
}

export function upgradeBenefits(plan: PublicPlan, baseline?: PublicPlan) {
  const has = (p: PublicPlan | undefined, key: string) =>
    p?.features.some((f) => f.enabled && f.key === key)
  const benefits = Object.entries(summaries)
    .filter(([key]) => has(plan, key) && !has(baseline, key))
    .map(([, copy]) => copy)
  if (!plan.price)
    return ["Public product page", "Standard directory placement", ...benefits]
  return benefits
}
