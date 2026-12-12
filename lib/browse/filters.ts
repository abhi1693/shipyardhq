import { PLATFORM_SLUGS, getPlatformMeta } from "@/lib/platforms/config"
import { PRICING_MODEL_SLUGS, getPricingModelMeta } from "@/lib/pricing/models"
import {
  PRODUCT_TYPE_SLUGS,
  getProductTypeMeta,
} from "@/lib/product-types/models"
import { BADGE_OPTIONS } from "@/lib/constants"
import type { BrowseSort, BrowsePageFilters } from "./cache"

type StrOrArr = string | string[] | undefined

export interface BrowseSearchParams {
  category?: StrOrArr
  sort?: StrOrArr
  q?: StrOrArr
  platform?: StrOrArr
  pricingModel?: StrOrArr
  productType?: StrOrArr
  minPrice?: StrOrArr
  maxPrice?: StrOrArr
  badge?: StrOrArr
}

const resolveSingle = (value: StrOrArr) =>
  Array.isArray(value) ? value[0] : value

const isBrowseSort = (value: string | undefined): value is BrowseSort =>
  value === "new" || value === "trending" || value === "votes" || value === "az"

const parsePriceBound = (value: string | undefined) => {
  if (!value) return undefined
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return undefined
  return Math.max(0, Math.min(500, Math.round(parsed)))
}

export const parseBrowseSearchParams = (
  params: BrowseSearchParams,
): BrowsePageFilters => {
  const categoryRaw = resolveSingle(params.category)
  const requestedSort = resolveSingle(params.sort)
  const sortRaw = requestedSort === "trending" ? "votes" : requestedSort
  const queryRaw = resolveSingle(params.q)?.trim()
  const platformRaw = resolveSingle(params.platform)
  const pricingModelRaw = resolveSingle(params.pricingModel)
  const productTypeRaw = resolveSingle(params.productType)
  const badgeRaw = resolveSingle(params.badge)

  return {
    category:
      categoryRaw && categoryRaw !== "__all__" ? categoryRaw.trim() : undefined,
    sort: isBrowseSort(sortRaw) ? sortRaw : "new",
    page: 1,
    query: queryRaw && queryRaw.length ? queryRaw : undefined,
    platform: getPlatformMeta(platformRaw)?.slug,
    pricingModel: getPricingModelMeta(pricingModelRaw)?.slug,
    productType: getProductTypeMeta(productTypeRaw)?.slug,
    minPrice: parsePriceBound(resolveSingle(params.minPrice)),
    maxPrice: parsePriceBound(resolveSingle(params.maxPrice)),
    badge: BADGE_OPTIONS.some((option) => option.value === badgeRaw)
      ? badgeRaw
      : undefined,
  }
}

export type BrowseFilterGroup = {
  name: "category" | "platform" | "pricingModel" | "productType"
  label: string
  options: { value: string; label: string }[]
}

export function browseCategoryFilter(
  categories: { slug: string; name: string }[],
): BrowseFilterGroup {
  return {
    name: "category",
    label: "Category",
    options: categories.map(({ slug, name }) => ({ value: slug, label: name })),
  }
}

export function browseFilterGroups(
  categories: { slug: string; name: string }[],
): BrowseFilterGroup[] {
  return [
    browseCategoryFilter(categories),
    {
      name: "pricingModel",
      label: "Pricing",
      options: PRICING_MODEL_SLUGS.map((value) => ({
        value,
        label: getPricingModelMeta(value)!.label,
      })),
    },
    {
      name: "platform",
      label: "Platform",
      options: PLATFORM_SLUGS.map((value) => ({
        value,
        label: getPlatformMeta(value)!.label,
      })),
    },
    {
      name: "productType",
      label: "Product type",
      options: PRODUCT_TYPE_SLUGS.map((value) => ({
        value,
        label: getProductTypeMeta(value)!.label,
      })),
    },
  ]
}
