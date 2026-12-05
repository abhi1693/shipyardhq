import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { weekOf } from "@/lib/homepage/edition"
import prisma from "@/lib/prisma"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"

// Each booking is a Monday (UTC) followed by product slugs in placement order.
// SHIPYARD_WEEKLY_SPONSORS={"2026-12-07":["lead-slug","partner-slug"]}
export async function getWeeklySponsors(week: string) {
  const config = process.env.SHIPYARD_WEEKLY_SPONSORS
  if (!config) return { lead: null, partners: [] }
  let schedule
  try {
    schedule = JSON.parse(config)
  } catch {
    console.warn("[homepage] Invalid weekly sponsorship schedule")
    return { lead: null, partners: [] }
  }
  const slots: unknown = schedule?.[week]
  if (!Array.isArray(slots)) return { lead: null, partners: [] }
  const slugs = [
    ...new Set(
      slots.filter(
        (slug): slug is string => typeof slug === "string" && slug.length > 0,
      ),
    ),
  ]
  if (!slugs.length) return { lead: null, partners: [] }
  const products = await prisma.product.findMany({
    where: buildPublicDiscoveryProductWhere({ slug: { in: slugs } }),
    select: {
      id: true,
      slug: true,
      name: true,
      tagline: true,
      logo: true,
      bannerImage: true,
    },
  })
  const bySlug = new Map(products.map((product) => [product.slug, product]))
  return {
    lead: bySlug.get(slugs[0]) ?? null,
    partners: slugs.slice(1).flatMap((slug) => bySlug.get(slug) ?? []),
  }
}

export async function getCurrentWeeklyLead() {
  "use cache"
  applyCache([TAGS.homepage, TAGS.products], DEFAULT_TTL.fast)
  const { lead } = await getWeeklySponsors(weekOf(new Date()))
  return lead
}
