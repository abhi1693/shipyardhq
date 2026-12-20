import "server-only"
import { unstable_rethrow } from "next/navigation"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import prisma from "@/lib/prisma"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import { getTrafficWindow } from "@/lib/server/analytics/trafficWindow"

export async function audience() {
  "use cache"
  applyCache(
    [TAGS.products, TAGS.categories, TAGS.analytics],
    DEFAULT_TTL.medium,
  )
  const [categories, traffic, directories] = await Promise.all([
    prisma.product.groupBy({
      by: ["categoryId"],
      where: buildPublicDiscoveryProductWhere(),
      _count: { _all: true },
    }),
    getTrafficWindow().catch((error) => {
      unstable_rethrow(error)
      return null
    }),
    prisma.submissionDirectory.count({ where: { status: "published" } }),
  ])
  return {
    products: categories.reduce((sum, c) => sum + c._count._all, 0),
    categories: categories.length,
    traffic,
    directories,
  }
}
