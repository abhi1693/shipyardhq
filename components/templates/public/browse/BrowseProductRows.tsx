import Link from "next/link"
import { BadgeCheck } from "lucide-react"

import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ProductPrice } from "@/components/atoms/product-price"
import type {
  ProductCardBase,
  ProductCardItem,
} from "@/components/molecules/ProductCard"
import { toProductCardItem } from "@/lib/products/card-item"
import { categoryPath, productCardPath } from "@/lib/routes"
import { trackDiscovery } from "@/lib/analytics/discoveryEvents"

export function BrowseProductRow({
  product,
  searchPosition,
  showCategory = true,
}: {
  showCategory?: boolean
  product: Pick<
    ProductCardItem,
    | "name"
    | "slug"
    | "logo"
    | "tagline"
    | "isVerified"
    | "isSponsored"
    | "sponsored"
    | "categories"
    | "pricingModel"
    | "startingPriceCents"
    | "currencyCode"
  >
  searchPosition?: number
}) {
  const isSponsored = Boolean(product.sponsored ?? product.isSponsored)
  const category = product.categories?.[0]
  function trackSearchClick() {
    if (searchPosition)
      trackDiscovery({
        name: "ai_search_result_click",
        params: {
          result_type: "product",
          result_position: searchPosition,
          placement: isSponsored ? "sponsored" : "organic",
        },
      })
  }

  return (
    <article className="browse-row" data-sponsored={isSponsored || undefined}>
      <div className="browse-product">
        <span className="browse-logo" aria-hidden="true">
          <ProductLogoImage
            src={product.logo}
            name={product.name}
            fill
            sizes="44px"
            optimizationWidth={88}
            className="object-cover"
          />
        </span>
        <div className="min-w-0">
          <div className="browse-product-title">
            <Link
              href={productCardPath(product.slug, { sponsored: isSponsored })}
              prefetch={isSponsored ? false : undefined}
              target={isSponsored ? "_blank" : undefined}
              rel={isSponsored ? "noopener noreferrer sponsored" : undefined}
              onClick={searchPosition ? trackSearchClick : undefined}
              onAuxClick={
                searchPosition
                  ? (event) => {
                      if (event.button === 1) trackSearchClick()
                    }
                  : undefined
              }
            >
              {product.name}
            </Link>
            {product.isVerified && (
              <BadgeCheck size={15} role="img" aria-label="Verified" />
            )}
            {isSponsored && <span className="browse-sponsored">Sponsored</span>}
          </div>
          {product.tagline && <p>{product.tagline}</p>}
        </div>
      </div>
      {showCategory && category?.slug && (
        <Link className="browse-category" href={categoryPath(category.slug)}>
          {category.name}
        </Link>
      )}
      <ProductPrice className="browse-price" product={product} />
    </article>
  )
}

export function BrowseProductRows({
  products,
  searchActive = false,
}: {
  products: ProductCardBase[]
  searchActive?: boolean
}) {
  return (
    <div className="browse-list" data-product-feed-section="fresh-finds">
      {products.map((product, index) => (
        <BrowseProductRow
          key={product.id}
          product={toProductCardItem(product)}
          searchPosition={searchActive ? index + 1 : undefined}
        />
      ))}
    </div>
  )
}
