import Link from "next/link"
import type { getCurrentWeeklyLead } from "@/lib/server/homepage/weekly-sponsors"
import {
  PRICING_PATH,
  productPath,
  sponsoredProductRedirectPath,
} from "@/lib/routes"

import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ProductCard } from "@/components/molecules/ProductCard"
import { toProductCardItem } from "@/lib/products/card-item"
import { getProductInterestSignalsMap } from "@/lib/server/analytics/productInterest"
import { getPartnerSpotlightProducts } from "@/actions/public/products/featured"
import { resolveProductCategories } from "@/lib/products/categories"
import {
  getPublicProductsByCategory,
  getPublicProductsByUseCase,
} from "@/actions/public/products/actions"

const SIMILAR_PRODUCTS_LIMIT = 3

export async function SimilarProductsServer({
  productId,
  categorySlug,
  useCaseSlug,
  variant = "card",
}: {
  productId: string
  categorySlug?: string | null
  useCaseSlug?: string | null
  variant?: "card" | "compact"
}) {
  if (!useCaseSlug && !categorySlug) return null

  const useCaseProducts = useCaseSlug
    ? await getPublicProductsByUseCase(
        useCaseSlug,
        productId,
        SIMILAR_PRODUCTS_LIMIT,
      )
    : []
  const similarProducts = useCaseProducts.length
    ? useCaseProducts
    : categorySlug
      ? await getPublicProductsByCategory(
          categorySlug,
          productId,
          SIMILAR_PRODUCTS_LIMIT,
        )
      : []

  if (!similarProducts.length) return null

  if (variant === "compact") {
    return (
      <div className="profile-related">
        {similarProducts.map((item) => (
          <Link key={item.id} href={productPath(item.slug)}>
            <ProductLogoImage
              src={item.logo}
              name={item.name}
              width={36}
              height={36}
              loading="lazy"
            />
            <span>
              <strong>{item.name}</strong>
              {item.tagline && <small>{item.tagline}</small>}
            </span>
          </Link>
        ))}
      </div>
    )
  }

  const interestMap = await getProductInterestSignalsMap({
    products: similarProducts.map((product) => ({
      id: product.id,
      slug: product.slug,
    })),
  })

  const cardItems = similarProducts.map((item) =>
    toProductCardItem({
      id: item.id,
      slug: item.slug,
      name: item.name,
      logo: item.logo ?? "",
      tagline: item.tagline ?? "",
      interest: interestMap.get(item.id) ?? null,
      analytics: item.analytics
        ? { upvotes: item.analytics.upvotes ?? 0 }
        : undefined,
      category: item.category
        ? {
            name: item.category.name ?? null,
            slug: item.category.slug ?? null,
          }
        : undefined,
      categories: resolveProductCategories(item.category, item.categories),
      isVerified: item.verification?.isVerified ?? false,
    }),
  )

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground">
        You may also like
      </h2>
      <div className="space-y-3">
        {cardItems.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  )
}

export async function DetailPromotionSlot({
  currentProductSlug,
  weeklyLead,
}: {
  currentProductSlug: string
  weeklyLead?: Awaited<ReturnType<typeof getCurrentWeeklyLead>>
}) {
  const lead = weeklyLead?.slug === currentProductSlug ? null : weeklyLead
  const product =
    lead ??
    (await getPartnerSpotlightProducts(12)).find(
      (item) => item.slug !== currentProductSlug,
    )
  return (
    <section
      className="profile-sponsor"
      aria-label={lead || !product ? "Weekly sponsor" : "Partner spotlight"}
    >
      <h2>{lead || !product ? "Weekly sponsor" : "Partner spotlight"}</h2>
      {product ? (
        <a
          href={sponsoredProductRedirectPath(product.slug)}
          target="_blank"
          rel="sponsored noopener noreferrer"
        >
          <strong>
            <ProductLogoImage
              src={product.logo}
              name={product.name}
              width={32}
              height={32}
              loading="lazy"
            />
            {product.name}
          </strong>
          {product.tagline && <p>{product.tagline}</p>}
        </a>
      ) : (
        <Link href={`${PRICING_PATH}#weekly-sponsor`}>
          <strong>Sponsor this spot</strong>
        </Link>
      )}
    </section>
  )
}
