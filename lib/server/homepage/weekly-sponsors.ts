import { weeklySponsorSlots } from "@/lib/homepage/feed-constants"
import { buildSignedImgproxyResponsiveImage } from "@/lib/images/imgproxy"
import {
  productReferralSelect,
  productReferralUrl,
} from "@/lib/products/referral-url"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { weekOf } from "@/lib/homepage/edition"
import prisma from "@/lib/prisma"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import {
  buildActivePlacementPlanFilter,
  getWeeklySponsorPlanIds,
} from "@/lib/products/priority-plans"

// Existing schedules can order entitled products within an edition.
function scheduledOrder(week: string): string[] {
  const config = process.env.SHIPYARD_WEEKLY_SPONSORS
  if (!config) return []
  let schedule
  try {
    schedule = JSON.parse(config)
  } catch {
    console.warn("[homepage] Invalid weekly sponsorship schedule")
    return []
  }
  const slots: unknown = schedule?.[week]
  if (!Array.isArray(slots)) return []
  return [
    ...new Set(
      slots.filter(
        (slug): slug is string => typeof slug === "string" && slug.length > 0,
      ),
    ),
  ]
}

export async function getWeeklySponsors(week: string) {
  const planIds = await getWeeklySponsorPlanIds()
  if (!planIds.length) return { lead: null, partners: [] }
  const products = await prisma.product.findMany({
    where: buildPublicDiscoveryProductWhere(
      buildActivePlacementPlanFilter(planIds, new Date()),
    ),
    orderBy: [{ planAssignedAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      tagline: true,
      ...productReferralSelect,
      logo: true,
      bannerImage: true,
    },
  })
  const positions = new Map(
    scheduledOrder(week).map((slug, index) => [slug, index]),
  )
  const rank = (slug: string) => positions.get(slug) ?? positions.size
  const [lead, ...partners] = products
    .map((product) => ({
      ...product,
      sponsoredWebsiteUrl: productReferralUrl(product, "sponsored-card"),
    }))
    .toSorted((a, b) => rank(a.slug) - rank(b.slug))
  return { lead: lead ?? null, partners }
}

export async function getCurrentWeeklyLead() {
  "use cache"
  applyCache([TAGS.homepage, TAGS.products, TAGS.plans], DEFAULT_TTL.fast)
  const { lead } = await getWeeklySponsors(weekOf(new Date()))
  return lead
}

export async function getWeeklySponsorCards(week: string) {
  const booked = await getWeeklySponsors(week)
  const sponsors = booked.lead
    ? [booked.lead, ...booked.partners]
    : booked.partners
  return Promise.all(
    sponsors.map(async (sponsor, index) => {
      if (!sponsor.bannerImage || index >= weeklySponsorSlots) return sponsor
      const artwork = await buildSignedImgproxyResponsiveImage({
        src: sponsor.bannerImage,
        widths: [192, 256, 320, 384, 480, 640, 768, 1024, 1280],
        defaultWidth: 384,
      })
      return { ...sponsor, artwork }
    }),
  )
}
