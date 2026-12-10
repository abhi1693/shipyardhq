import Link from "next/link"
import type { ComponentProps } from "react"

import { ProductWebsiteLink } from "@/components/molecules/ProductWebsiteLink"
import { BROWSE_PATH, productPath } from "@/lib/routes"

type Props = Omit<ComponentProps<"a">, "href"> & {
  product: {
    slug?: string
    sponsoredWebsiteUrl?: string | null
    sponsored?: boolean | null
    isSponsored?: boolean | null
  }
  sponsored?: boolean | null
}

export function ProductPlacementLink({
  product,
  sponsored = product.sponsored ?? product.isSponsored,
  ...props
}: Props) {
  if (sponsored && product.slug && product.sponsoredWebsiteUrl) {
    return (
      <ProductWebsiteLink
        {...props}
        href={product.sponsoredWebsiteUrl}
        productSlug={product.slug}
        rel="noopener noreferrer sponsored"
      />
    )
  }

  return (
    <Link
      {...props}
      href={product.slug ? productPath(product.slug) : BROWSE_PATH}
    />
  )
}
