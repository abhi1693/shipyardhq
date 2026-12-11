import type {
  ProductCardBase,
  ProductCardData,
  ProductCardItem,
} from "@/components/molecules/ProductCard"
import { resolveProductCategories } from "@/lib/products/categories"
import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import type { ProductInterestSignals } from "@/types/product-interest"
import { hasEditorPickBadge } from "@/lib/products/badges"

const coerceDate = (value?: string | Date | null): string | undefined => {
  if (!value) return undefined
  return value instanceof Date ? value.toISOString() : value
}

export const toProductCardItem = (
  base: ProductCardBase,
  overrides: Partial<ProductCardItem> = {},
): ProductCardItem => {
  const {
    categoryName = base.category?.name ?? null,
    categorySlug = base.category?.slug ?? null,
    isSponsored = Boolean(base.sponsored),
    isVerified = base.isVerified,
    scoreCount = base.scoreCount,
    variant = isSponsored ? "sponsored" : "default",
  } = overrides

  return {
    ...base,
    ...overrides,
    badges: overrides.badges ?? base.badges ?? [],
    scoreCount,
    categoryName,
    categorySlug,
    categories: resolveProductCategories(
      { name: categoryName, slug: categorySlug },
      overrides.categories ?? base.categories,
    ),
    createdAt: overrides.createdAt ?? coerceDate(base.createdAt),
    updatedAt: overrides.updatedAt ?? coerceDate(base.updatedAt),
    isSponsored,
    variant,
    isVerified: Boolean(isVerified),
  }
}

export function toProductFeedItem(
  product: ProductCardData,
  shuffleRank: number,
): HomepageFeedItem {
  const {
    categoryName = product.category?.name ?? null,
    categorySlug = product.category?.slug ?? null,
  } = product
  const sponsored = Boolean(product.sponsored ?? product.isSponsored)
  return {
    id: product.id,
    slug: product.slug,
    pricingModel: product.pricingModel,
    startingPriceCents: product.startingPriceCents,
    currencyCode: product.currencyCode,
    sponsoredWebsiteUrl: product.sponsoredWebsiteUrl,
    name: product.name,
    logo: product.logo,
    tagline:
      product.tagline ||
      "Discover launch-ready tools from indie makers worldwide.",
    createdAt: coerceDate(product.createdAt) ?? "",
    updatedAt: coerceDate(product.updatedAt) ?? "",
    badges: product.badges ?? [],
    category: categoryName,
    categorySlug,
    categories: product.categories ?? [],
    upvoteCount: product.analytics?.upvotes ?? 0,
    scoreCount: product.scoreCount,
    updatesCount: product.updatesCount,
    isSponsored: sponsored,
    isVoted: Boolean(product.isVoted),
    isVerified: Boolean(product.isVerified),
    variant: product.variant ?? (sponsored ? "sponsored" : "default"),
    interest: product.interest ?? null,
    shuffleRank,
  }
}

export function toDiscoveryFeedItem(
  product: ProductCardBase,
  interest?: ProductInterestSignals,
) {
  const item = toProductFeedItem(product, Math.random())
  if (!item.isSponsored && hasEditorPickBadge(item.badges)) {
    item.variant = "promoted"
  }
  item.interest = interest ?? null
  return item
}
