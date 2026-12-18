import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import type { getPartnerSpotlightProducts } from "@/actions/public/products/featured"

export function PromotedShips({
  products,
}: {
  products: Awaited<ReturnType<typeof getPartnerSpotlightProducts>>
}) {
  const [product] = products
  if (!product) return null
  return (
    <section className="ranking-panel ranking-partner">
      <h2>Partner spotlight</h2>
      <ProductPlacementLink product={product} sponsored>
        <span className="ranking-logo">
          <ProductLogoImage
            name={product.name}
            src={product.logo}
            width={44}
            height={44}
          />
        </span>
        <span>
          <strong>{product.name}</strong>
          {product.tagline && <small>{product.tagline}</small>}
        </span>
      </ProductPlacementLink>
    </section>
  )
}
