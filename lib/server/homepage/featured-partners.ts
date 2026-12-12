import { rotatingSponsor } from "@/lib/products/sponsorRotation"
import { sponsorQuery } from "@/lib/server/placementReservations"
import {
  productReferralSelect,
  productReferralUrl,
} from "@/lib/products/referral-url"
import {
  FEATURED_PARTNER_POSITIONS,
  FEATURED_PARTNERS_PER_ROW,
  HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY,
  isFeaturedPartnerPlan,
  placementSlug,
} from "@/lib/constants"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import prisma from "@/lib/prisma"
import { getPartnerSpotlightPlanIds } from "@/lib/products/priority-plans"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import { stableUnitInterval } from "@/lib/stable-random"

export function assignFeaturedPartners<
  T extends { id: string; position?: string; plan: { slug: string } | null },
>(products: T[], rotationKey: string) {
  const at = /^\d{4}-\d\d-\d\dT\d\d$/.test(rotationKey)
    ? new Date(rotationKey + ":00:00Z")
    : new Date(0)
  const ranked = products
    .map((product) => ({
      product,
      rank: stableUnitInterval(`featured-partner:${rotationKey}:${product.id}`),
    }))
    .sort((a, b) => a.rank - b.rank || a.product.id.localeCompare(b.product.id))
    .map(({ product }) => product)
  const included = ranked.filter(
    (p) => !p.position && p.plan && !isFeaturedPartnerPlan(p.plan.slug),
  )
  return FEATURED_PARTNER_POSITIONS.map(({ slug, after }) => {
    const legacy = ranked.filter(
      (p) => !p.position && placementSlug(p.plan?.slug ?? "") === slug,
    )
    const row: T[] = []
    for (let index = 0; index < FEATURED_PARTNERS_PER_ROW; index++) {
      const slot = "partner:" + after + ":" + (index + 1)
      const candidates = ranked.filter(
        (p) => p.position === slot && !row.some((other) => other.id === p.id),
      )
      const product =
        rotatingSponsor(candidates, (p) => p.id, at) ??
        legacy.shift() ??
        included.shift()
      if (product) row[index] = product
    }
    return row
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
  const query = sponsorQuery(planIds, "partner:", new Date())
  const products = await prisma.product.findMany({
    where: buildPublicDiscoveryProductWhere(query.where),
    select: {
      ...productReferralSelect,
      ...query.select,
      id: true,
      slug: true,
      name: true,
      logo: true,
      tagline: true,
      plan: { select: { slug: true } },
    },
  })
  const cards = products.flatMap(({ reservations, ...product }) =>
    (reservations?.length ? reservations : [undefined]).map((r) => ({
      ...product,
      position: r?.slot,
      sponsoredWebsiteUrl: productReferralUrl(product, "sponsored-card"),
    })),
  )
  return assignFeaturedPartners(cards, rotationKey)
}
