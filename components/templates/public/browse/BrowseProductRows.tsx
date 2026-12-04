import Link from "next/link"
import { BadgeCheck, ImageIcon } from "lucide-react"

import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { categoryPath } from "@/lib/routes"
import type {
  ProductCardBase,
  ProductCardItem,
} from "@/components/molecules/ProductCard"
import { toProductCardItem } from "@/lib/products/card-item"
import { productCardPath } from "@/lib/routes"

function ProductLogo({ product }: { product: ProductCardItem }) {
  if (!product.logo) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#eff4ff] text-[#43474c]">
        <ImageIcon className="h-6 w-6" aria-hidden />
      </div>
    )
  }

  return (
    <ProductLogoImage
      src={product.logo}
      name={product.name}
      fill
      sizes="44px"
      className="object-cover"
    />
  )
}

export function BrowseProductRow({ product }: { product: ProductCardItem }) {
  const isSponsored = Boolean(product.sponsored ?? product.isSponsored)
  const href = productCardPath(product.slug, { sponsored: isSponsored })
  const redirectsToWebsite = isSponsored
  const category = product.categories?.[0]

  return (
    <article
      className="browse-row group"
      data-sponsored={isSponsored || undefined}
    >
      <Link
        href={href}
        aria-label={product.name}
        prefetch={redirectsToWebsite ? false : undefined}
        target={redirectsToWebsite ? "_blank" : undefined}
        rel={redirectsToWebsite ? "noopener noreferrer sponsored" : undefined}
        className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#eff4ff]"
      >
        <ProductLogo product={product} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            href={href}
            prefetch={redirectsToWebsite ? false : undefined}
            target={redirectsToWebsite ? "_blank" : undefined}
            rel={
              redirectsToWebsite ? "noopener noreferrer sponsored" : undefined
            }
            className="truncate text-base font-bold text-[#061d31] transition group-hover:text-[#1e5766]"
          >
            {product.name}
          </Link>
          {product.isVerified && (
            <BadgeCheck
              className="size-4 text-[#387591]"
              aria-label="Verified"
            />
          )}
        </div>
        <p className="line-clamp-1 text-sm text-[#43474c]">{product.tagline}</p>
      </div>
      {isSponsored ? (
        <span className="rounded bg-[#fbf5fc] px-2 py-1 text-xs font-semibold text-[#69396f]">
          Sponsored
        </span>
      ) : category?.slug ? (
        <Link
          className="hidden max-w-36 text-right text-xs text-[#526773] sm:block"
          href={categoryPath(category.slug)}
        >
          {category.name}
        </Link>
      ) : null}
    </article>
  )
}

export function BrowseProductRows({
  products,
}: {
  products: ProductCardBase[]
}) {
  const items = products.map((product) => toProductCardItem(product))

  return (
    <div
      className="overflow-hidden rounded-xl border border-[#d8e2e6]"
      data-product-feed-section="fresh-finds"
    >
      {items.map((item) => (
        <BrowseProductRow key={item.id} product={item} />
      ))}
    </div>
  )
}
