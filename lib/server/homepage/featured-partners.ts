import {
  productReferralSelect,
  productReferralUrl,
} from "@/lib/products/referral-url"
import {
  FEATURED_PARTNER_POSITIONS,
  FEATURED_PARTNERS_PER_ROW,
  HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY,
  isFeaturedPartnerPlan,
} from "@/lib/constants"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import prisma from "@/lib/prisma"
import {
  buildActivePlacementPlanFilter,
  getPartnerSpotlightPlanIds,
} from "@/lib/products/priority-plans"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import { stableUnitInterval } from "@/lib/stable-random"

export function assignFeaturedPartners<
  T extends { id: string; plan: { slug: string } | null },
>(products: T[], rotationKey: string) {
  const ranked = products
    .map((product) => ({
      product,
      rank: stableUnitInterval(`featured-partner:${rotationKey}:${product.id}`),
    }))
    .sort((a, b) => a.rank - b.rank || a.product.id.localeCompare(b.product.id))
    .map(({ product }) => product)
  const included = ranked.filter(
    (p) => p.plan && !isFeaturedPartnerPlan(p.plan.slug),
  )
  return FEATURED_PARTNER_POSITIONS.map(({ slug }) => {
    const booked = ranked
      .filter((p) => p.plan?.slug === slug)
      .slice(0, FEATURED_PARTNERS_PER_ROW)
    return [
      ...booked,
      ...included.splice(0, FEATURED_PARTNERS_PER_ROW - booked.length),
    ]
  })
}

export async function getHomepageFeaturedPartners(rotationKey: string) {
  "use cache"
  const feature = HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY
  applyCache(
    [
      TAGS.homepage,
      TAGS.products,
      TAGS.plans,
      TAGS.placement(feature),
      TAGS.planFeature(feature),
    ],
    DEFAULT_TTL.fast,
  )
  const planIds = await getPartnerSpotlightPlanIds(feature)
  if (!planIds.length) return FEATURED_PARTNER_POSITIONS.map(() => [])
  const products = await prisma.product.findMany({
    where: buildPublicDiscoveryProductWhere(
      buildActivePlacementPlanFilter(planIds, new Date()),
    ),
    select: {
      ...productReferralSelect,
      id: true,
      slug: true,
      name: true,
      logo: true,
      tagline: true,
      plan: { select: { slug: true } },
    },
  })
  return assignFeaturedPartners(
    products.map((product) => ({
      ...product,
      sponsoredWebsiteUrl: productReferralUrl(product, "sponsored-card"),
    })),
    rotationKey,
  )
}
