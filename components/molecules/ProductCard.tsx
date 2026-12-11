import type { ReactNode } from "react"

import ProductFeedCard from "@/components/molecules/ProductFeedCard"
import { toProductFeedItem } from "@/lib/products/card-item"
import type { ProductCardVariant } from "@/types/product-card"
import type { ProductInterestSignals } from "@/types/product-interest"
import {
  resolveProductCategories,
  type ProductCategorySummary,
} from "@/lib/products/categories"
import { stableUnitInterval } from "@/lib/stable-random"
export type { ProductCardVariant } from "@/types/product-card"

export type ProductCardBase = {
  sponsoredWebsiteUrl?: string | null
  id: string
  slug: string
  name: string
  logo: string
  tagline: string
  pricingModel?: "free" | "freemium" | "subscription" | "one_time" | "custom"
  startingPriceCents?: number | null
  currencyCode?: string | null
  analytics?: { upvotes?: number | null } | null
  category?: { name?: string | null; slug?: string | null } | null
  categories?: ProductCategorySummary[] | null
  type?: string | null
  platforms?: string[] | null
  keywords?: string[] | null
  alternatives?: { name: string; slug: string }[] | null
  badges?: string[] | null
  sponsored?: boolean
  isVerified?: boolean
  createdAt?: string | Date | null
  updatedAt?: string | Date | null
  scoreCount?: number
  interest?: ProductInterestSignals | null
}

export type ProductCardData = ProductCardBase & {
  isVoted?: boolean
  updatesCount?: number
  categoryName?: string | null
  categorySlug?: string | null
  isSponsored?: boolean
  meta?: ReactNode
  variant?: ProductCardVariant
}

export type ProductCardItem = ProductCardData & {
  createdAt?: string
  updatedAt?: string
}

interface ProductCardProps {
  product: ProductCardItem
  className?: string
  variant?: ProductCardVariant
}

export function ProductCard({ product, className, variant }: ProductCardProps) {
  const item = toProductFeedItem(
    product,
    stableUnitInterval(`product-card:${product.id}:${product.slug}`),
  )
  item.categories = resolveProductCategories(
    { name: item.category, slug: item.categorySlug },
    item.categories,
  )
  return (
    <ProductFeedCard
      item={item}
      className={className}
      meta={product.meta}
      variant={variant ?? product.variant}
    />
  )
}
