import type { BrowseSearchParams } from "./seo"
import { pluralize } from "@/lib/pluralize"
import { cache } from "react"
import { notFound } from "next/navigation"
import { getProductFeedPage } from "@/actions/public/products/feedPage"
import { getCategories } from "@/lib/server/catalog"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import type { Prisma } from "@/lib/vendor/prisma/client"
import { getPlatformMeta } from "@/lib/platforms/config"
import { getPricingModelMeta } from "@/lib/pricing/models"
import { getProductTypeMeta } from "@/lib/product-types/models"
import { BADGE_OPTIONS } from "@/lib/constants"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"

import { browseSortLabelMap, isBrowseSort, type BrowseSort } from "./sort"

export const BROWSE_INITIAL_PAGE_SIZE = 50

export type BrowsePageFilters = {
  tag?: string
  alternative?: string
  backlinkVerified?: boolean
  category?: string
  sort: BrowseSort
  page: number
  query?: string
  platform?: string
  pricingModel?: string
  productType?: string
  minPrice?: number
  maxPrice?: number
  badge?: string
}

const normalizePriceBound = (value: number | undefined) => {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined
  return Math.max(0, Math.min(500, Math.round(value * 100) / 100))
}

export const normalizeBrowseFilters = (
  filters: BrowsePageFilters,
): BrowsePageFilters => {
  const page =
    Number.isFinite(filters.page) && filters.page > 0 ? filters.page : 1
  const query = filters.query?.trim()
  let minPrice = normalizePriceBound(filters.minPrice)
  let maxPrice = normalizePriceBound(filters.maxPrice)
  const pricingModel = getPricingModelMeta(filters.pricingModel)?.slug
  if (
    typeof minPrice === "number" &&
    typeof maxPrice === "number" &&
    minPrice > maxPrice
  ) {
    const previousMin = minPrice
    minPrice = maxPrice
    maxPrice = previousMin
  }
  return {
    category: filters.category || undefined,
    sort: filters.sort,
    page,
    query: query && query.length ? query : undefined,
    platform: getPlatformMeta(filters.platform)?.slug,
    pricingModel,
    productType: getProductTypeMeta(filters.productType)?.slug,
    minPrice:
      pricingModel !== "free" && typeof minPrice === "number" && minPrice > 0
        ? minPrice
        : undefined,
    maxPrice:
      pricingModel !== "free" && typeof maxPrice === "number" && maxPrice < 500
        ? maxPrice
        : undefined,
    badge: filters.badge || undefined,
  }
}

type CategoryWithProductCount = {
  id: string
  name: string
  slug: string
  icon: string
  description: string
  createdAt: Date
  updatedAt: Date
  _count: { products: number }
}

type CategoryWithAssignmentCount = Omit<CategoryWithProductCount, "_count"> & {
  _count: { productAssignments: number }
}

const CATEGORY_QUERY = {
  where: {
    productAssignments: {
      some: {
        product: buildPublicDiscoveryProductWhere(),
      },
    },
  },
  include: {
    _count: {
      select: {
        productAssignments: {
          where: {
            product: buildPublicDiscoveryProductWhere(),
          },
        },
      },
    },
  },
  orderBy: [{ productAssignments: { _count: "desc" } }, { name: "asc" }],
} satisfies Prisma.CategoryFindManyArgs

export async function getBrowseCategories(): Promise<
  CategoryWithProductCount[]
> {
  "use cache"
  applyCache(
    [
      "browse:filter-categories",
      TAGS.categoryDirectory,
      TAGS.categories,
      TAGS.products,
    ],
    DEFAULT_TTL.slow,
  )

  const categoriesRaw = (await getCategories(
    CATEGORY_QUERY,
  )) as CategoryWithAssignmentCount[]

  return categoriesRaw.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    icon: category.icon,
    description: category.description,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
    _count: {
      products: category._count.productAssignments,
    },
  }))
}

function priceBound(raw: string | null) {
  if (raw === null) return undefined
  const amount = Number(raw)
  if (!Number.isFinite(amount) || amount < 0) notFound()
  return Math.min(500, Math.round(amount * 100) / 100)
}

function parseBrowseFilters(path: string) {
  const params = new URLSearchParams(path.split("?")[1])
  const sort = params.get("sort") ?? (params.has("q") ? "relevance" : "new")
  const page = Number(params.get("page") ?? 1)
  const platform = getPlatformMeta(params.get("platform"))?.slug
  const pricingModel = getPricingModelMeta(params.get("pricingModel"))?.slug
  const productType = getProductTypeMeta(params.get("productType"))?.slug
  const badge = params.get("badge") ?? undefined
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > Math.floor(2147483647 / BROWSE_INITIAL_PAGE_SIZE) ||
    !isBrowseSort(sort) ||
    (params.has("platform") && !platform) ||
    (params.has("pricingModel") && !pricingModel) ||
    (params.has("productType") && !productType) ||
    (badge && !BADGE_OPTIONS.some((item) => item.value === badge)) ||
    ["verified", "backlinkVerified"].some(
      (key) => params.has(key) && params.get(key) !== "true",
    )
  )
    notFound()
  let minPrice = priceBound(params.get("minPrice"))
  let maxPrice = priceBound(params.get("maxPrice"))
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
    [minPrice, maxPrice] = [maxPrice, minPrice]
  return {
    page,
    sort,
    platform,
    pricingModel,
    productType,
    badge,
    minPrice: pricingModel !== "free" && minPrice ? minPrice : undefined,
    maxPrice:
      pricingModel !== "free" && maxPrice !== 500 ? maxPrice : undefined,
    category: params.get("category") ?? undefined,
    query: params.get("q") ?? undefined,
    tag: params.get("tag") ?? undefined,
    alternative: params.get("alternative") ?? undefined,
    verified: params.get("verified") === "true",
    backlinkVerified: params.get("backlinkVerified") === "true",
  }
}

// Metadata and the HTML results share the same filtered query within a request.
export const getBrowseResult = cache(async (path: string) => {
  const filters = parseBrowseFilters(path)
  const { query, page, ...facets } = filters
  const feedFilters = { ...facets, q: query }
  const [result, categories] = await Promise.all([
    getProductFeedPage({
      kind: "browse",
      ...feedFilters,
      page,
      pageSize: BROWSE_INITIAL_PAGE_SIZE,
    }),
    getBrowseCategories(),
  ])
  const products = result.items
  const total = result.total ?? 0
  if (page > 1 && !products.length) notFound()

  const sortLabel = browseSortLabelMap[filters.sort] ?? browseSortLabelMap.new

  const selectedCategoryLabel = filters.category
    ? categories.find(
        (entry: (typeof categories)[number]) => entry.slug === filters.category,
      )?.name
    : undefined

  const hasActiveFilters = Boolean(
    filters.tag ||
    filters.alternative ||
    filters.verified ||
    filters.backlinkVerified ||
    filters.category ||
    filters.platform ||
    filters.pricingModel ||
    filters.productType ||
    typeof filters.minPrice === "number" ||
    typeof filters.maxPrice === "number" ||
    filters.badge ||
    (filters.query && filters.query.length > 0) ||
    filters.sort !== "new",
  )

  const filterSummary: string[] = [
    `Showing ${products.length} ${pluralize(products.length, "result")}`,
    `Sorted by ${sortLabel}`,
  ]

  const chips: { key: keyof BrowseSearchParams; label: string }[] = []
  function add(key: keyof BrowseSearchParams, label: string) {
    chips.push({ key, label })
    filterSummary.push(label)
  }
  if (filters.category) {
    add("category", `Category: ${selectedCategoryLabel ?? filters.category}`)
  }

  const platformLabel = getPlatformMeta(filters.platform)?.label
  if (platformLabel) {
    add("platform", `Platform: ${platformLabel}`)
  }

  const pricingLabel = getPricingModelMeta(filters.pricingModel)?.label
  if (pricingLabel) {
    add("pricingModel", `Pricing: ${pricingLabel}`)
  }

  const productTypeLabel = getProductTypeMeta(filters.productType)?.label
  if (productTypeLabel) {
    add("productType", `Type: ${productTypeLabel}`)
  }

  if (
    typeof filters.minPrice === "number" ||
    typeof filters.maxPrice === "number"
  ) {
    const min = filters.minPrice ?? 0
    const max = filters.maxPrice
    add(
      "minPrice",
      typeof max === "number" ? `Price: $${min}–$${max}` : `Price: $${min}+`,
    )
  }

  if (filters.badge) {
    const badgeLabel =
      BADGE_OPTIONS.find((option) => option.value === filters.badge)?.label ??
      filters.badge
    add("badge", `Badge: ${badgeLabel}`)
  }

  if (filters.tag) add("tag", `Tag: ${filters.tag}`)
  if (filters.alternative)
    add("alternative", `Alternative to: ${filters.alternative}`)
  if (filters.verified) add("verified", "Verified products")
  if (filters.backlinkVerified) add("backlinkVerified", "Verified backlink")
  if (query) filterSummary.push(`Search: ${query}`)
  const labels = filterSummary.slice(2)
  if (filters.sort !== (query ? "relevance" : "new")) labels.push(sortLabel)
  if (page > 1) labels.push(`Page ${page}`)
  const pageTitle = ["App Directory", ...labels].join(" · ")

  return {
    filters,
    feedFilters,
    priority: result.priority,
    products,
    hasMore: result.hasMore,
    total,
    categories,
    filterSummary,
    chips,
    sortLabel,
    hasActiveFilters,
    pageTitle,
  }
})
