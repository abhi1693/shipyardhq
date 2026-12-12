import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  getPublicUserProfile,
  getUserProductsPage,
  type UserProductsPageResult,
} from "@/actions/public/users/actions"
import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import {
  buildPublicDiscoveryProductWhere,
  buildPublicDiscoverySqlFilter,
} from "@/lib/products/public-discovery"

type PublicUserProfile = NonNullable<
  Awaited<ReturnType<typeof getPublicUserProfile>>
>

type BadgeSummary = {
  showcase: string[]
  overflow: number
}

type CategoryEntry = {
  slug: string
  name: string
  count: number
}

export type UserProfilePayload = {
  profile: PublicUserProfile
  productsPage: UserProductsPageResult
  totalProducts: number
  verifiedCount: number
  categories: CategoryEntry[]
  badges: BadgeSummary
  earliestLaunch: string | null
}

const BADGE_SHOWCASE_LIMIT = 6

export async function getUserProfilePayload(
  id: string,
  page = 1,
): Promise<UserProfilePayload | null> {
  "use cache"
  applyCache(
    ["users:profile:payload", TAGS.users, TAGS.user(id), TAGS.products],
    DEFAULT_TTL.medium,
  )

  const profile = await getPublicUserProfile(id)
  if (!profile) {
    return null
  }

  const publishedProductWhere: Prisma.ProductWhereInput =
    buildPublicDiscoveryProductWhere({
      userId: profile.id,
    })

  const [
    verifiedCount,
    categoryProducts,
    activeBadges,
    earliestLaunchRow,
    productsPage,
  ] = await Promise.all([
    prisma.product.count({
      where: {
        ...publishedProductWhere,
        verification: { is: { isVerified: true } },
      },
    }),
    prisma.product.findMany({
      where: publishedProductWhere,
      select: {
        category: { select: { name: true, slug: true } },
        categories: {
          select: {
            category: { select: { name: true, slug: true } },
          },
        },
      },
    }),
    prisma.productBadge.findMany({
      where: {
        product: { is: publishedProductWhere },
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: {
        badge: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.$queryRaw<{ earliest: Date | null }[]>`
        SELECT MIN(COALESCE(p."publishedAt", p."createdAt")) as "earliest"
        FROM "Product" AS p
        WHERE p."userId" = ${profile.id}
          AND p."status" = 'published'
          ${buildPublicDiscoverySqlFilter("p")}
      `,
    getUserProductsPage({ userId: profile.id, page }),
  ])

  const totalProducts = Math.max(
    profile._count?.products ?? 0,
    productsPage.total ?? 0,
  )

  const categoriesBySlug = new Map<string, CategoryEntry>()
  for (const product of categoryProducts) {
    const seen = new Set<string>()
    for (const category of [
      product.category,
      ...product.categories.map((row) => row.category),
    ]) {
      if (seen.has(category.slug)) continue
      seen.add(category.slug)
      const entry = categoriesBySlug.get(category.slug)
      if (entry) entry.count += 1
      else categoriesBySlug.set(category.slug, { ...category, count: 1 })
    }
  }
  const categoryEntries = [...categoriesBySlug.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  )

  const badgeShowcase: string[] = []
  let badgeOverflow = 0
  const seenBadges = new Set<string>()
  for (const badge of activeBadges) {
    if (seenBadges.has(badge.badge)) {
      continue
    }
    seenBadges.add(badge.badge)
    if (badgeShowcase.length < BADGE_SHOWCASE_LIMIT) {
      badgeShowcase.push(badge.badge)
    } else {
      badgeOverflow += 1
    }
  }

  const earliestLaunchValue = earliestLaunchRow[0]?.earliest ?? null
  const earliestLaunch = earliestLaunchValue
    ? new Date(earliestLaunchValue).toISOString()
    : null

  return {
    profile,
    productsPage,
    totalProducts,
    verifiedCount,
    categories: categoryEntries,
    badges: {
      showcase: badgeShowcase,
      overflow: badgeOverflow,
    },
    earliestLaunch,
  }
}
