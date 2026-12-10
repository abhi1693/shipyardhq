import { getKeywordTagBySlug } from "@/actions/public/tags/actions"
import { getCurrentLeaderboardRun } from "@/lib/server/leaderboard/v2"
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
  type ProductCardRecord,
} from "@/lib/products/selects"
import { getCurrentScoreMap } from "@/lib/products/leaderboard-scores"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import {
  buildActivePlacementPlanFilter,
  buildRegularPlacementPlanFilter,
  getPriorityPlacementPlanIds,
} from "@/lib/products/priority-plans"

interface GetBrowseProductsOptions {
  useCaseSlug?: string
  categorySlug?: string
  tagSlug?: string
  backlinkVerified?: boolean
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

type UseCaseCategoryRef = Prisma.UseCaseCategoryGetPayload<{
  select: { categoryId: true }
}>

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
  useCaseSlug,
  categorySlug,
  tagSlug,
  backlinkVerified,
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
    [
      TAGS.products,
      TAGS.categories,
      TAGS.keywords,
      TAGS.badges,
      TAGS.leaderboard,
      TAGS.planFeature("priorityPlacement"),
    ],
    DEFAULT_TTL.medium,
  )

  const skip = (page - 1) * pageSize

  let categoryIds: string[] | undefined

  if (useCaseSlug) {
    const useCase = await prisma.useCase.findUnique({
      where: { slug: useCaseSlug },
      include: {
        categories: { select: { categoryId: true } },
      },
    })

    if (!useCase) return { products: [], hasMore: false, total: 0 }

    categoryIds = useCase.categories.map(
      (uc: UseCaseCategoryRef) => uc.categoryId,
    )

    // If a use case is selected but has no assigned categories,
    // return no results instead of ignoring the filter.
    if (!categoryIds?.length) {
      return { products: [], hasMore: false, total: 0 }
    }
  }

  if (categorySlug) {
    const category = await prisma.category.findUnique({
      where: { slug: categorySlug },
    })
    if (!category) return { products: [], hasMore: false, total: 0 }
    // A category narrows the selected use-case set; it must not replace it.
    if (categoryIds && !categoryIds.includes(category.id)) {
      return { products: [], hasMore: false, total: 0 }
    }
    categoryIds = [category.id]
  }

  // Prepare keyword token variants for array matching
  const q = query?.trim()
  const tokens = q ? q.split(/[\s,]+/).filter(Boolean) : []
  const tokensLower = tokens.map((t) => t.toLowerCase())
  const now = new Date()

  const priceFilter: Prisma.ProductWhereInput | null = (() => {
    const hasMin = typeof minPriceCents === "number"
    const hasMax = typeof maxPriceCents === "number"
    if (!hasMin && !hasMax) return null

    const startingPriceFilter: Prisma.IntNullableFilter = {
      ...(hasMin ? { gte: minPriceCents } : {}),
      ...(hasMax ? { lte: maxPriceCents } : {}),
    }

    if (!hasMin || (minPriceCents ?? 0) <= 0) {
      return {
        OR: [
          { pricingModel: "free" },
          { startingPriceCents: 0 },
          { startingPriceCents: startingPriceFilter },
        ],
      }
    }

    return { startingPriceCents: startingPriceFilter }
  })()

  const tag = tagSlug ? await getKeywordTagBySlug(tagSlug) : null
  if (tagSlug && !tag) return { products: [], hasMore: false, total: 0 }

  const verificationFilter: Prisma.ProductVerificationWhereInput = {
    ...(backlinkVerified ? { backlinkIsVerified: true } : {}),
    ...(verified ? { isVerified: true } : {}),
  }

  const categoryFilter = buildProductCategoryFilter(categoryIds)

  const andFilters: Prisma.ProductWhereInput[] = [
    ...(priceFilter ? [priceFilter] : []),
    ...(categoryFilter ? [categoryFilter] : []),
  ]

  const productFilters: Prisma.ProductWhereInput = {
    ...(Object.keys(verificationFilter).length
      ? { verification: { is: verificationFilter } }
      : {}),
    ...(tag
      ? {
          keywordIndex: {
            some: { keyword: tag.keyword, productStatus: "published" },
          },
        }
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
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { tagline: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            {
              category: {
                is: { name: { contains: q, mode: "insensitive" } },
              },
            },
            {
              categories: {
                some: {
                  category: {
                    is: { name: { contains: q, mode: "insensitive" } },
                  },
                },
              },
            },
            // Keyword array matches (best-effort for case)
            ...(tokens.length ? [{ keywords: { hasSome: tokens } }] : []),
            ...(tokensLower.length
              ? [{ keywords: { hasSome: tokensLower } }]
              : []),
            { keywords: { has: q } },
          ],
        }
      : {}),
  }
  const baseWhere = buildPublicDiscoveryProductWhere(productFilters)

  const priorityPlanIds = await getPriorityPlacementPlanIds()

  const priorityWhere: Prisma.ProductWhereInput = {
    AND: [baseWhere, buildActivePlacementPlanFilter(priorityPlanIds, now)],
  }

  const regularWhere: Prisma.ProductWhereInput = {
    AND: [baseWhere, buildRegularPlacementPlanFilter(priorityPlanIds, now)],
  }

  // Compute counts to perform correct merged pagination
  const [totalPriority, totalRegular] = priorityPlanIds.length
    ? await Promise.all([
        prisma.product.count({
          where: priorityWhere,
        }),
        prisma.product.count({
          where: regularWhere,
        }),
      ])
    : [
        0,
        await prisma.product.count({
          where: baseWhere,
        }),
      ]

  const total = totalPriority + totalRegular
  if (skip >= total) return { products: [], hasMore: false, total }

  const priorityTake = Math.min(pageSize, Math.max(0, totalPriority - skip))
  const regularSkip = Math.max(0, skip - totalPriority)
  const run = sort === "trending" ? await getCurrentLeaderboardRun(now) : null
  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [
    sort === "az" ? { name: "asc" } : { createdAt: "desc" },
    { id: "asc" },
  ]
  async function fetchSegment(
    where: Prisma.ProductWhereInput,
    offset: number,
    limit: number,
  ): Promise<ProductCardRecord[]> {
    if (!limit) return []
    const window = { skip: offset, take: limit }
    const select = { product: { select: productCardSelect } }
    let ranked: { product: ProductCardRecord }[]
    let rankedFilter: Prisma.ProductWhereInput
    if (run) {
      const scoreFilter = { runId: run.id, score: { gt: 0 } }
      rankedFilter = { leaderboardScores: { some: scoreFilter } }
      ranked = await prisma.productLeaderboardScore.findMany({
        where: { ...scoreFilter, product: where },
        orderBy: [{ score: "desc" }, { productId: "asc" }],
        ...window,
        select,
      })
    } else if (sort === "votes") {
      const upvotes = { gt: 0 }
      rankedFilter = { analytics: { is: { upvotes } } }
      ranked = await prisma.productAnalytics.findMany({
        where: { product: where, upvotes },
        orderBy: [{ upvotes: "desc" }, { productId: "asc" }],
        ...window,
        select,
      })
    } else {
      return prisma.product.findMany({
        where,
        orderBy,
        ...window,
        select: productCardSelect,
      })
    }

    const items = ranked.map((entry) => entry.product)
    if (items.length === limit) return items
    // Only a window starting beyond the ranked subset needs its exact size.
    let unrankedSkip = 0
    if (offset > 0 && !items.length) {
      const rankedCount = await prisma.product.count({
        where: { AND: [where, rankedFilter] },
      })
      unrankedSkip = Math.max(0, offset - rankedCount)
    }
    const unranked = await prisma.product.findMany({
      where: { AND: [where, { NOT: rankedFilter }] },
      orderBy,
      skip: unrankedSkip,
      take: limit - items.length,
      select: productCardSelect,
    })
    return [...items, ...unranked]
  }

  const [priorityProducts, regularProducts] = await Promise.all([
    fetchSegment(priorityWhere, skip, priorityTake),
    fetchSegment(regularWhere, regularSkip, pageSize - priorityTake),
  ])
  const allProducts = [...priorityProducts, ...regularProducts]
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
