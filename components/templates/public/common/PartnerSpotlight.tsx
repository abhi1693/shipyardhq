import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import { SquareImage } from "@/components/molecules/SquareImage"
import { isOptimizedImageSrc } from "@/lib/images/sources"

export type PartnerSpotlightProduct = {
  sponsoredWebsiteUrl?: string | null
  slug: string
  name: string
  logo: string
  tagline: string | null
}

export function PartnerSpotlight({
  product,
}: {
  product: PartnerSpotlightProduct | null
}) {
  if (!product) return null

  const tagline = product.tagline?.trim()
  const logoSrc = isOptimizedImageSrc(product.logo) ? product.logo : null
  const logoFallback = product.name.slice(0, 1).toUpperCase()

  return (
    <div
      data-partner-spotlight
      className="fixed bottom-0 left-0 z-[60] w-full border-t border-[#cdded2] bg-[#f0f6f1] text-[#203b2c]"
    >
      <div className="mx-auto flex h-12 max-w-[1200px] items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          <span className="text-xs font-semibold text-[#516959]">
            Partner Spotlight
          </span>
          <span className="hidden h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/95 p-1 sm:flex">
            {logoSrc ? (
              <SquareImage
                src={logoSrc}
                alt={product.name}
                size={36}
                loading="lazy"
                fetchPriority="low"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-sm font-semibold text-[#213145]">
                {logoFallback}
              </span>
            )}
          </span>
          <ProductPlacementLink
            product={product}
            sponsored
            className="min-w-0 truncate text-sm font-semibold text-[#243f30] hover:text-[#132a1c] hover:underline"
          >
            <span>{product.name}</span>
            {tagline ? (
              <span className="hidden font-normal text-[#516959] lg:inline">
                {": "}
                {tagline}
              </span>
            ) : null}
          </ProductPlacementLink>
        </div>
      </div>
    </div>
  )
}
