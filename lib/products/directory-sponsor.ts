import {
  productReferralSelect,
  productReferralUrl,
} from "@/lib/products/referral-url"
import { getPublicPlans, type PublicPlan } from "@/actions/public/plans/actions"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  CATEGORY_SPONSOR_FEATURE_KEY,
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

  return selectSponsor(
    getCategorySponsorOffer(await getPublicPlans()),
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
  return selectSponsor(
    getTagSponsorOffer(await getPublicPlans()),
    "tag:" + keyword,
    {
      keywordIndex: { some: { keyword } },
    },
  )
}

async function selectSponsor(
  {
    standalone,
    includedPlans,
    price,
  }: ReturnType<typeof getCategorySponsorOffer<PublicPlan>>,
  slot: string,
  match: Prisma.ProductWhereInput,
) {
  const planIds = includedPlans.map((plan) => plan.id)
  if (standalone) planIds.push(standalone.id)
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
  const reserved = products.find((p) =>
    p.reservations?.some((r) => r.slot === slot),
  )
  const booked = products.filter(
    (product) => standalone && product.planId === standalone.id,
  )
  const pool = reserved
    ? [reserved]
    : (booked.length ? booked : products).filter((p) => !p.reservations?.length)
  const hour = Math.floor(now.getTime() / 3_600_000)
  const product = pool[hour % pool.length]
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
