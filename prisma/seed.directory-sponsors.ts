import type { PrismaClient } from "@/lib/vendor/prisma/client"
import {
  CATEGORY_SPONSOR_FEATURE_KEY,
  CATEGORY_SPONSOR_PLAN_SLUG,
  TAG_SPONSOR_FEATURE_KEY,
  TAG_SPONSOR_PLAN_SLUG,
  FEATURED_PARTNER_POSITIONS,
  HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY,
  HERO_WEEKLY_SPOT_FEATURE_KEY,
  WEEKLY_SPONSOR_PLAN_SLUG,
} from "@/lib/constants"

// Development examples only. Never overwrite a configured offer.
export async function seedDirectorySponsors(prisma: PrismaClient) {
  const offers = [
    {
      slug: CATEGORY_SPONSOR_PLAN_SLUG,
      name: "Category sponsor",
      price: 1900,
      key: CATEGORY_SPONSOR_FEATURE_KEY,
    },
    {
      slug: TAG_SPONSOR_PLAN_SLUG,
      name: "Tag sponsor",
      price: 900,
      key: TAG_SPONSOR_FEATURE_KEY,
    },
    {
      slug: WEEKLY_SPONSOR_PLAN_SLUG,
      name: "Weekly sponsorship",
      price: 4900,
      key: HERO_WEEKLY_SPOT_FEATURE_KEY,
    },
    ...FEATURED_PARTNER_POSITIONS.map(({ slug, after, priceCents }) => ({
      slug,
      name: `Featured partner after product ${after}`,
      price: priceCents,
      key: HOMEPAGE_FEATURED_PARTNER_FEATURE_KEY,
    })),
  ]
  for (const offer of offers) {
    for (const type of ["one_time_price", "recurring_price"] as const) {
      const recurring = type === "recurring_price"
      const slug =
        offer.slug === WEEKLY_SPONSOR_PLAN_SLUG
          ? recurring
            ? offer.slug
            : offer.slug + "-once"
          : recurring
            ? offer.slug + "-recurring"
            : offer.slug
      await prisma.plan.upsert({
        where: { slug },
        update: {},
        create: {
          slug,
          name: offer.name,
          price: offer.price,
          type,
          boostForDays: 7,
          ...(recurring
            ? ({
                paymentFrequencyCount: 1,
                paymentFrequencyInterval: "week",
                subscriptionPeriodCount: 10,
                subscriptionPeriodInterval: "year",
              } as const)
            : {}),
          assignments: {
            create: { enabled: true, feature: { connect: { key: offer.key } } },
          },
        },
      })
    }
  }
}
