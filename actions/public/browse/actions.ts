import type { BrowseSort } from "@/lib/browse/sort"
import { getKeywordTagBySlug } from "@/actions/public/tags/actions"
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
import {
  buildPublicDiscoveryProductWhere,
  productTagMatch,
} from "@/lib/products/public-discovery"
import { parseDiscoveryQuery } from "@/lib/site-search"
import { getIndexedProductSlugs } from "@/lib/server/search/catalog-products"

interface GetBrowseProductsOptions {
  productIds?: string[]
  tagSlug?: string
  backlinkVerified?: boolean
  categorySlug?: string
  verified?: boolean
  sort?: BrowseSort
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

export async function getBrowseProducts(
  {
    productIds,
    categorySlug,
    tagSlug,
    backlinkVerified,
    verified,
    sort,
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
  }: GetBrowseProductsOptions,
  prioritySlugs: string[] = [],
) {
  "use cache"
  applyCache(
    [TAGS.products, TAGS.categories, TAGS.alternativeProducts],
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
  if (tagsOnly && !text) return { products: [], hasMore: false, total: 0 }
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
    ...(productIds ? { id: { in: productIds } } : {}),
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
    if (sort !== "votes") {
      return prisma.product.findMany({
        where,
        orderBy,
        ...window,
        select: productCardSelect,
      })
    }
    const upvotes = { gt: 0 }
    const rankedFilter = { analytics: { is: { upvotes } } }
    const ranked = await prisma.productAnalytics.findMany({
      where: { product: where, upvotes },
      orderBy: [{ upvotes: "desc" }, { productId: "asc" }],
      ...window,
      select: { product: { select: productCardSelect } },
    })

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

  const exactMatch: Prisma.ProductWhereInput = {
    OR: [{ name: { equals: literal, mode: "insensitive" } }, { slug }],
  }
  // Resolve the winner against the full filtered set, even for later pages.
  // An exact product search must never promote a competing product.
  let prioritySlug: string | undefined
  if (q && prioritySlugs.length) {
    const candidateFilter = { slug: { in: prioritySlugs } }
    const matches = await prisma.product.findMany({
      where: {
        AND: [
          baseWhere,
          tagsOnly ? candidateFilter : { OR: [candidateFilter, exactMatch] },
        ],
      },
      select: { slug: true, name: true },
      orderBy: { id: "asc" },
    })
    const exact =
      !tagsOnly &&
      matches.find(
        (item) =>
          item.slug === slug || item.name.toLowerCase() === q.toLowerCase(),
      )
    const allowed = new Set(matches.map((item) => item.slug))
    prioritySlug = prioritySlugs.find((value) =>
      exact ? value === exact.slug : allowed.has(value),
    )
  }
  const organicWhere = prioritySlug
    ? { AND: [baseWhere, { NOT: { slug: prioritySlug } }] }
    : baseWhere
  const nameMatch: Prisma.ProductWhereInput = { name: contains }
  const organicGroups =
    q && !tagsOnly && (!sort || sort === "relevance")
      ? [
          { AND: [organicWhere, exactMatch] },
          { AND: [organicWhere, nameMatch, { NOT: exactMatch }] },
          { AND: [organicWhere, { NOT: { OR: [exactMatch, nameMatch] } }] },
        ]
      : [organicWhere]
  const groups: Prisma.ProductWhereInput[] = prioritySlug
    ? [{ AND: [baseWhere, { slug: prioritySlug }] }, ...organicGroups]
    : organicGroups

  const counts = await Promise.all(
    groups.map((where, index) =>
      prioritySlug && index === 0 ? 1 : prisma.product.count({ where }),
    ),
  )
  let total = 0
  const pages = groups.map((where, index) => {
    const groupStart = total
    total += counts[index]
    const start = Math.max(groupStart, skip)
    const end = Math.min(total, skip + pageSize)
    if (start >= end) return []
    return fetchSegment(where, start - groupStart, end - start)
  })
  const allProducts = (await Promise.all(pages)).flat()
  const products = allProducts.map((product) =>
    mapProductCardRecordToBase(product, now),
  )
  const hasMore = skip + products.length < total

  return { products, hasMore, total, prioritySlug }
}
