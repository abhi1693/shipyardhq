import {
  buildCatalogQueryCacheKey,
  cacheCatalogQuery,
} from "@/lib/server/catalog-query-cache"
import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import type { FeaturedProduct } from "@/types"
import { featuredProductSelect } from "@/types"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
export async function getProducts(
  badge: string,
  limit = 24,
): Promise<FeaturedProduct[]> {
  "use cache"
  applyCache([TAGS.products, TAGS.badges, `badge:${badge}`], DEFAULT_TTL.fast)

  const now = new Date()
  const entries = await prisma.productBadge.findMany({
    where: {
      badge,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      product: buildPublicDiscoveryProductWhere(),
    },
    take: limit,
    select: featuredProductSelect,
    orderBy: { createdAt: "asc" },
  })

  return entries as unknown as FeaturedProduct[]
}

export async function getTrendingProducts(limit = 12) {
  "use cache"
  applyCache(
    [TAGS.products, TAGS.trending, TAGS.leaderboard, TAGS.analytics],
    DEFAULT_TTL.fast,
  )

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  const trending = await prisma.productBadge.findMany({
    distinct: ["productId"],
    take: limit,
    orderBy: {
      product: {
        analytics: {
          upvotes: "desc",
        },
      },
    },
    where: {
      product: buildPublicDiscoveryProductWhere({
        createdAt: { lte: new Date() },
        updatedAt: { gte: yesterday },
        analytics: {
          upvotes: {
            gt: 0,
          },
        },
      }),
    },
    select: featuredProductSelect,
  })

  return trending as unknown as Prisma.ProductBadgeGetPayload<{
    select: typeof featuredProductSelect
  }>[]
}

export async function getTopCategories(limit = 12) {
  "use cache"
  applyCache([TAGS.categories], DEFAULT_TTL.slow)

  return cacheCatalogQuery({
    key: buildCatalogQueryCacheKey("top-categories", { limit }),
    ttlSeconds: DEFAULT_TTL.slow,
    loader: async () => {
      const categories = await prisma.category.findMany({
        orderBy: {
          productAssignments: {
            _count: "desc",
          },
        },
        take: limit,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          icon: true,
          _count: {
            select: {
              productAssignments: true,
            },
          },
        },
      })

      return categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        icon: category.icon,
        _count: {
          products: category._count.productAssignments,
        },
      }))
    },
  })
}

// Get featured products filtered by category slug
export async function getFeaturedByCategorySlug(
  slug: string,
  limit = 6,
): Promise<FeaturedProduct[]> {
  "use cache"
  applyCache(
    [TAGS.products, TAGS.featured, TAGS.badges, TAGS.category(String(slug))],
    DEFAULT_TTL.fast,
  )

  const now = new Date()
  const entries = await prisma.productBadge.findMany({
    where: {
      badge: "featured",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      product: buildPublicDiscoveryProductWhere({
        OR: [
          { category: { slug } },
          { categories: { some: { category: { slug } } } },
        ],
      }),
    },
    select: featuredProductSelect,
    orderBy: { createdAt: "desc" },
    take: limit,
  })

  return entries as unknown as FeaturedProduct[]
}

// Get published products whose assigned plan includes Partner Spotlight.
