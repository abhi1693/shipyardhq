import Link from "next/link"
import { Plus } from "lucide-react"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import {
  CATEGORY_SPONSOR_PLAN_SLUG,
  TAG_SPONSOR_PLAN_SLUG,
} from "@/lib/constants"
import { PRICING_PATH, sponsoredProductRedirectPath } from "@/lib/routes"

type Sponsor = {
  slug: string
  name: string
  tagline: string | null
  logo: string | null
}

export function DirectorySponsorSlot({
  kind,
  product,
  price,
  term,
}: {
  kind: "category" | "tag"
  product: Sponsor | null
  price: string | null
  term?: string
}) {
  return (
    <Link
      href={
        product
          ? sponsoredProductRedirectPath(product.slug)
          : `${PRICING_PATH}#${kind === "tag" ? TAG_SPONSOR_PLAN_SLUG : CATEGORY_SPONSOR_PLAN_SLUG}`
      }
      prefetch={false}
      target={product ? "_blank" : undefined}
      rel={product ? "sponsored noopener noreferrer" : undefined}
      data-category-sponsor={kind === "category" || undefined}
      data-tag-sponsor={kind === "tag" || undefined}
      className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#ddcfe4] bg-linear-to-r from-[#faf7fb] via-[#f6eff9] to-[#eee1f3] px-4 py-3 text-[#49374f] transition-colors hover:border-[#b797c5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#785686]"
    >
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#e4d8e9] bg-white text-[#805c8c]"
      >
        {product ? (
          <ProductLogoImage
            src={product.logo}
            name={product.name}
            width={44}
            height={44}
            sizes="44px"
            optimizationWidth={88}
            className="size-full object-contain"
          />
        ) : (
          <Plus size={19} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <small className="block text-xs font-medium text-[#715779]">
          {kind === "tag" ? "Tag sponsor" : "Category sponsor"}
        </small>
        <strong className="line-clamp-2 break-words font-semibold group-hover:underline">
          {product?.name ?? `Sponsor this ${kind}`}
        </strong>
        {product?.tagline && (
          <span className="line-clamp-2 text-sm text-[#654f6e]">
            {product.tagline}
          </span>
        )}
      </span>
      {!product && price && (
        <span className="shrink-0 text-right">
          <strong className="block text-base font-semibold tabular-nums">
            {price}
          </strong>
          {term && (
            <small className="block text-xs text-[#715779]">{term}</small>
          )}
        </span>
      )}
    </Link>
  )
}
