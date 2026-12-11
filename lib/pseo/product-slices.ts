import { notFound } from "next/navigation"
import { directoryPageNumber } from "@/lib/directory-url"
import {
  BROWSE_INITIAL_PAGE_SIZE,
  normalizeBrowseFilters,
  type BrowsePageFilters,
} from "@/lib/browse/cache"
import {
  parseBrowseSearchParams,
  type BrowseSearchParams,
} from "@/lib/browse/filters"
import type { Metadata } from "next"

import { getBrowseProducts } from "@/actions/public/browse/actions"
import type { ProductCardBase } from "@/components/molecules/ProductCard"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  MIN_INDEXABLE_PRODUCTS,
  NOINDEX_FOLLOW_ROBOTS,
  canonicalForInventoryCount,
  robotsForInventoryCount,
} from "@/lib/seo/indexing"
import type {
  Platform,
  PricingModel,
  ProductType,
} from "@/lib/vendor/prisma/client"
import { getPlatformMeta } from "@/lib/platforms/config"
import { pricingModelValueFromSlug } from "@/lib/pricing/models"
import { productTypeValueFromSlug } from "@/lib/product-types/models"
import { buildFaqStructuredData, type FaqEntryInput } from "@/lib/seo/faq"

export const PSEO_MIN_INDEXABLE_PRODUCTS = MIN_INDEXABLE_PRODUCTS
export const PSEO_INTERSECTION_ROBOTS = NOINDEX_FOLLOW_ROBOTS
export const PSEO_PRODUCT_SLICE_PAGE_SIZE = BROWSE_INITIAL_PAGE_SIZE

export type PseoSearchParamValue = string | string[] | undefined

export type PseoSearchParams = BrowseSearchParams & {
  verified?: PseoSearchParamValue
  page?: PseoSearchParamValue
}

export type ParsedPseoSearchParams = BrowsePageFilters & {
  verified: boolean
}

export type ProductSliceFilters = {
  productIds?: string[]
  categorySlug?: string
  platform?: Platform
  pricingModel?: PricingModel
  productType?: ProductType
  verified?: boolean
  badge?: string
  alternativeSlug?: string
}

export type ProductSlicePayload = {
  products: ProductCardBase[]
  hasMore: boolean
  total: number
}

const resolveSingle = (value: PseoSearchParamValue) =>
  Array.isArray(value) ? value[0] : value

export const parsePseoSearchParams = (
  params: PseoSearchParams,
): ParsedPseoSearchParams => {
  const page = directoryPageNumber(params.page)
  const filters = normalizeBrowseFilters(parseBrowseSearchParams(params))

  return {
    ...filters,

    page,
    verified: resolveSingle(params.verified) === "true",
  }
}

export const pseoRobotsForTotal = (total: number): Metadata["robots"] =>
  robotsForInventoryCount(total)

export const pseoCanonicalForTotal = (
  canonical: string,
  parent: string,
  total: number,
) =>
  canonicalForInventoryCount({
    canonical,
    parent,
    productCount: total,
  })

export async function getProductSlicePayload({
  filters,
  parsed,
  pageSize = PSEO_PRODUCT_SLICE_PAGE_SIZE,
}: {
  filters: ProductSliceFilters
  parsed: ParsedPseoSearchParams
  pageSize?: number
}): Promise<ProductSlicePayload> {
  "use cache"
  applyCache(
    [
      TAGS.products,
      TAGS.categories,
      TAGS.alternativeProducts,
      TAGS.planFeature("priorityPlacement"),
    ],
    DEFAULT_TTL.medium,
  )

  const pricingModel =
    filters.pricingModel ?? pricingModelValueFromSlug(parsed.pricingModel)
  const result = await getBrowseProducts({
    productIds: filters.productIds,
    categorySlug: filters.categorySlug ?? parsed.category,
    platform: filters.platform ?? getPlatformMeta(parsed.platform)?.value,
    pricingModel,
    minPriceCents:
      pricingModel !== "free" && parsed.minPrice != null
        ? parsed.minPrice * 100
        : undefined,
    maxPriceCents:
      pricingModel !== "free" && parsed.maxPrice != null
        ? parsed.maxPrice * 100
        : undefined,
    type: filters.productType ?? productTypeValueFromSlug(parsed.productType),
    verified: filters.verified || parsed.verified,
    badge: filters.badge,
    alternativeSlug: filters.alternativeSlug,
    sort: parsed.sort,
    page: parsed.page,
    pageSize,
    query: parsed.query,
  })

  if (parsed.page > 1 && !result.products.length) notFound()
  return {
    products: result.products,
    hasMore: result.hasMore,
    total: result.total ?? result.products.length,
  }
}

export const getProductSliceTotal = async (filters: ProductSliceFilters) => {
  const payload = await getProductSlicePayload({
    filters,
    parsed: {
      sort: "new",
      page: 1,
      verified: Boolean(filters.verified),
    },
    pageSize: 1,
  })

  return payload.total
}

export const platformSlugFromMaybe = (value?: string | null) =>
  getPlatformMeta(value)?.slug

export const platformValueFromMaybe = (value?: string | null) =>
  getPlatformMeta(value)?.value

export const pricingValueFromMaybe = (value?: string | null) =>
  pricingModelValueFromSlug(value)

export const productTypeValueFromMaybe = (value?: string | null) =>
  productTypeValueFromSlug(value)

export function buildDirectoryFaq({
  title,
  count,
  qualifier,
  pageUrl,
}: {
  title: string
  count: number
  qualifier: string
  pageUrl: string
}) {
  const entries: FaqEntryInput[] = [
    {
      question: `What are the best ${qualifier}?`,
      answer: `${title} lists ${count} ${count === 1 ? "product" : "products"} currently discoverable on Shipyard. The page can be sorted by newest, popularity, or name to compare active launches.`,
    },
    {
      question: `How does Shipyard choose ${qualifier}?`,
      answer:
        "Shipyard uses published product listings, category assignments, pricing model, platform support, badges, verification signals, and launch activity to build each directory slice.",
    },
    {
      question: "How often is this page updated?",
      answer:
        "This directory page revalidates frequently and reflects new published launches, product edits, badges, and verification changes.",
    },
  ]

  return buildFaqStructuredData(entries, { pageUrl })
}
