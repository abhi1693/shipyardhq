import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import type {
  Platform,
  PricingModel,
  ProductType,
} from "@/lib/vendor/prisma/client"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  mapProductCardRecordToBase,
  productCardSelect,
} from "@/lib/products/selects"
import { getCurrentScoreMap } from "@/lib/products/leaderboard-scores"
import {
  buildPublicDiscoveryProductWhere,
  productTagMatch,
} from "@/lib/products/public-discovery"
import { parseDiscoveryQuery } from "@/lib/site-search"
import { getIndexedProductSlugs } from "@/lib/server/search/catalog-products"
import {
  buildPriorityPlanFilter,
  buildRegularPlanFilter,
  getPriorityPlacementPlanIds,
} from "@/lib/products/priority-plans"

interface GetBrowseProductsOptions {
  productIds?: string[]
  categorySlug?: string
  verified?: boolean
  sort?: "new" | "trending" | "votes" | "az"
  page?: number
  pageSize?: number
  query?: string
  platform?: Platform
  pricingModel?: PricingModel
  type?: ProductType
  minPriceCents?: number
  maxPriceCents?: number
  badge?: string
  alternativeSlug?: string
}

const buildProductCategoryFilter = (
  categoryIds?: string[],
): Prisma.ProductWhereInput | null => {
  if (!categoryIds?.length) return null

  return {
    OR: [
      { categoryId: { in: categoryIds } },
      { categories: { some: { categoryId: { in: categoryIds } } } },
    ],
  }
}

export async function getBrowseProducts({
  productIds,
  categorySlug,
  verified,
  sort = "new",
  page = 1,
  pageSize = 20,
  query,
  platform,
  pricingModel,
  type,
  minPriceCents,
  maxPriceCents,
  badge,
  alternativeSlug,
}: GetBrowseProductsOptions) {
  "use cache"
  applyCache(
    [TAGS.products, TAGS.categories, TAGS.planFeature("priorityPlacement")],
    DEFAULT_TTL.medium,
  )

  const skip = (page - 1) * pageSize

  let categoryIds: string[] | undefined

  if (categorySlug) {
    const category = await prisma.category.findUnique({
      where: { slug: categorySlug },
    })
    if (!category) return { products: [], hasMore: false, total: 0 }
    categoryIds = [category.id]
  }

  const { text, tagsOnly } = parseDiscoveryQuery(query ?? "")
  const q = text.replace(/\s+/g, " ")
  const indexedSlugs =
    !tagsOnly && q.length >= 3 && q.length <= 120
      ? await getIndexedProductSlugs(q)
      : []
  const tokens = q ? q.split(/[\s,]+/).filter(Boolean) : []
  const tokensLower = tokens.map((token) => token.toLowerCase())
  const slug = q.toLowerCase().replaceAll(" ", "-")
  const literal = q.replace(/[\\%_]/g, "\\$&")
  const contains = { contains: literal, mode: "insensitive" } as const
  const now = new Date()

  const priceFilter: Prisma.ProductWhereInput | null = (() => {
    const hasMin = typeof minPriceCents === "number"
    const hasMax = typeof maxPriceCents === "number"
    if (!hasMin && !hasMax) return null

    const startingPriceFilter: Prisma.IntNullableFilter = {
      ...(hasMin ? { gte: minPriceCents } : {}),
      ...(hasMax ? { lte: maxPriceCents } : {}),
    }

    const paidPrice: Prisma.ProductWhereInput = {
      pricingModel: { not: "free" },
      currencyCode: { equals: "USD", mode: "insensitive" },
      startingPriceCents: startingPriceFilter,
    }

    if (!hasMin || (minPriceCents ?? 0) <= 0) {
      return {
        OR: [{ pricingModel: "free" }, { startingPriceCents: 0 }, paidPrice],
      }
    }

    return paidPrice
  })()

  const verificationFilter: Prisma.ProductVerificationWhereInput = {
    ...(verified ? { isVerified: true } : {}),
  }

  const categoryFilter = buildProductCategoryFilter(categoryIds)

  const andFilters: Prisma.ProductWhereInput[] = [
    ...(priceFilter ? [priceFilter] : []),
    ...(categoryFilter ? [categoryFilter] : []),
  ]

  const productFilters: Prisma.ProductWhereInput = {
    ...(productIds ? { id: { in: productIds } } : {}),
    ...(Object.keys(verificationFilter).length
      ? { verification: { is: verificationFilter } }
      : {}),
    ...(platform ? { platforms: { has: platform } } : {}),
    ...(pricingModel ? { pricingModel } : {}),
    ...(type ? { type } : {}),
    ...(badge
      ? {
          ProductBadge: {
            some: {
              badge,
              OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            },
          },
        }
      : {}),
    ...(alternativeSlug
      ? {
          alternatives: {
            some: {
              slug: alternativeSlug,
            },
          },
        }
      : {}),
    ...(andFilters.length ? { AND: andFilters } : {}),
    ...(tagsOnly && q
      ? productTagMatch(q, q.length >= 3)
      : q
        ? {
            OR: [
              ...(indexedSlugs.length ? [{ slug: { in: indexedSlugs } }] : []),
              { slug },
              { name: contains },
              { tagline: contains },
              { description: contains },
              {
                category: {
                  is: { name: contains },
                },
              },
              {
                categories: {
                  some: {
                    category: {
                      is: { name: contains },
                    },
                  },
                },
              },
              ...(tokens.length ? [{ keywords: { hasEvery: tokens } }] : []),
              ...(q !== q.toLowerCase() && tokensLower.length
                ? [{ keywords: { hasEvery: tokensLower } }]
                : []),
              { keywords: { has: q } },
              productTagMatch(q, q.length >= 3),
            ],
          }
        : {}),
  }
  const baseWhere = buildPublicDiscoveryProductWhere(productFilters)

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "votes"
      ? { analytics: { upvotes: "desc" } }
      : sort === "trending"
        ? { analytics: { upvotes: "desc" } }
        : sort === "az"
          ? { name: "asc" }
          : { createdAt: "desc" }

  const priorityPlanIds = await getPriorityPlacementPlanIds()

  const placements: Prisma.ProductWhereInput[] = priorityPlanIds.length
    ? [
        { AND: [baseWhere, buildPriorityPlanFilter(priorityPlanIds, now)] },
        { AND: [baseWhere, buildRegularPlanFilter(priorityPlanIds, now)] },
      ]
    : [baseWhere]
  const exactMatch: Prisma.ProductWhereInput = {
    OR: [{ name: { equals: literal, mode: "insensitive" } }, { slug }],
  }
  const groups =
    q && !tagsOnly && sort === "new"
      ? placements.flatMap((where) => [
          { AND: [where, exactMatch] },
          { AND: [where, { NOT: exactMatch }] },
        ])
      : placements

  const counts = await Promise.all(
    groups.map((where) => prisma.product.count({ where })),
  )
  let total = 0
  const pages = groups.map((where, index) => {
    const groupStart = total
    total += counts[index]
    const start = Math.max(groupStart, skip)
    const end = Math.min(total, skip + pageSize)
    if (start >= end) return []
    return prisma.product.findMany({
      where,
      orderBy: [orderBy, { id: "asc" }],
      skip: start - groupStart,
      take: end - start,
      select: productCardSelect,
    })
  })
  const allProducts = (await Promise.all(pages)).flat()
  const scoreMap = await getCurrentScoreMap(allProducts.map((p) => p.id))
  const products = allProducts.map((product) =>
    mapProductCardRecordToBase(product, now, {
      scoreByProductId: scoreMap,
      priorityPlanIds,
      placementNow: now,
    }),
  )
  const hasMore = skip + products.length < total

  return { products, hasMore, total }
}
