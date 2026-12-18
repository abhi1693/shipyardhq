import { rotatingSponsor } from "@/lib/products/sponsorRotation"
import {
  productReferralSelect,
  productReferralUrl,
} from "@/lib/products/referral-url"
import { getPublicPlans, type PublicPlan } from "@/actions/public/plans/actions"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  CATEGORY_SPONSOR_FEATURE_KEY,
  placementSlug,
  TAG_SPONSOR_FEATURE_KEY,
} from "@/lib/constants"
import {
  getCategorySponsorOffer,
  getTagSponsorOffer,
} from "@/lib/pricing/offer"
import type { Prisma } from "@/lib/vendor/prisma/client"
import prisma from "@/lib/prisma"
import { sponsorQuery } from "@/lib/server/placementReservations"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"

export async function getCategorySponsor(categorySlug: string) {
  "use cache"
  applyCache(
    [
      TAGS.products,
      TAGS.categories,
      TAGS.plans,
      TAGS.planFeature(CATEGORY_SPONSOR_FEATURE_KEY),
      TAGS.placement(CATEGORY_SPONSOR_FEATURE_KEY),
    ],
    DEFAULT_TTL.fast,
  )

  const plans = await getPublicPlans()
  return selectSponsor(
    getCategorySponsorOffer(plans),
    plans,
    "category:" + categorySlug,
    {
      OR: [
        { category: { slug: categorySlug } },
        { categories: { some: { category: { slug: categorySlug } } } },
      ],
    },
  )
}

export async function getTagSponsor(keyword: string) {
  "use cache"
  applyCache(
    [
      TAGS.products,
      TAGS.keywords,
      TAGS.plans,
      TAGS.planFeature(TAG_SPONSOR_FEATURE_KEY),
      TAGS.placement(TAG_SPONSOR_FEATURE_KEY),
    ],
    DEFAULT_TTL.fast,
  )
  const plans = await getPublicPlans()
  return selectSponsor(getTagSponsorOffer(plans), plans, "tag:" + keyword, {
    keywordIndex: { some: { keyword } },
  })
}

async function selectSponsor(
  {
    standalone,
    includedPlans,
    price,
  }: ReturnType<typeof getCategorySponsorOffer<PublicPlan>>,
  plans: PublicPlan[],
  slot: string,
  match: Prisma.ProductWhereInput,
) {
  const planIds = includedPlans.map((plan) => plan.id)
  const standaloneIds = plans
    .filter(
      (p) =>
        standalone &&
        placementSlug(p.slug) === placementSlug(standalone.slug) &&
        p.features.some(
          (f) =>
            f.enabled &&
            f.key ===
              (slot.startsWith("tag:")
                ? TAG_SPONSOR_FEATURE_KEY
                : CATEGORY_SPONSOR_FEATURE_KEY),
        ),
    )
    .map((p) => p.id)
  planIds.push(...standaloneIds)
  const now = new Date()
  const query = sponsorQuery(planIds, slot, new Date(now))
  const products = planIds.length
    ? await prisma.product.findMany({
        where: buildPublicDiscoveryProductWhere({
          AND: [query.where, match],
        }),
        orderBy: { id: "asc" },
        select: {
          ...query.select,
          ...productReferralSelect,
          planId: true,
          slug: true,
          name: true,
          tagline: true,
          logo: true,
        },
      })
    : []
  const exact = products.filter((p) =>
    p.reservations?.some((r) => r.slot === slot),
  )
  const legacy = products.filter((p) => !p.reservations?.length)
  const booked = legacy.filter(
    (p) => p.planId && standaloneIds.includes(p.planId),
  )
  const product = rotatingSponsor(
    exact.length ? exact : booked.length ? booked : legacy,
    (p) => p.slug,
    now,
  )
  return {
    product: product
      ? {
          ...product,
          sponsoredWebsiteUrl: productReferralUrl(product, "sponsored-card"),
        }
      : null,
    price,
    term:
      standalone?.priceSuffix ??
      (standalone ? `for ${standalone.boostForDays} days` : undefined),
  }
}
