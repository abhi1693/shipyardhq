import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import { ExternalLink, ImageIcon } from "lucide-react"

import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ProductCategoryPills } from "@/components/molecules/ProductCategoryPills"
import { cn } from "@/lib/utils"

function ProductImage({ item }: { item: HomepageFeedItem }) {
  if (!item.logo) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#e5eeff] text-[#4c6077]">
        <ImageIcon className="h-10 w-10" aria-hidden />
      </div>
    )
  }

  return (
    <ProductLogoImage
      src={item.logo}
      name={item.name}
      fill
      sizes="(min-width: 1024px) 370px, (min-width: 768px) 50vw, 100vw"
      className="object-cover transition duration-500 group-hover:scale-105"
    />
  )
}

function ProductCard({ item }: { item: HomepageFeedItem }) {
  const pricingLabel = item.pricingModel
    ? item.pricingModel
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
    : null

  return (
    <article className="group overflow-hidden rounded-lg border border-[#e2e8f0] bg-white transition hover:shadow-xl">
      <ProductPlacementLink
        product={item}
        sponsored={item.isSponsored}
        className="relative block h-48 overflow-hidden bg-[#e5eeff]"
      >
        <ProductImage item={item} />
        {(item.isSponsored || item.badges.length > 0) && (
          <span className="absolute right-4 top-4 rounded bg-[#f97316] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-lg">
            {item.isSponsored ? "Sponsored" : "Featured Launch"}
          </span>
        )}
      </ProductPlacementLink>
      <div className="p-6">
        <div className="mb-2 flex items-start justify-between gap-4">
          <ProductPlacementLink
            product={item}
            sponsored={item.isSponsored}
            className="min-w-0 text-2xl font-semibold tracking-tight text-black transition group-hover:text-[#0051d5]"
          >
            {item.name}
          </ProductPlacementLink>
        </div>
        <p className="mb-5 text-base leading-7 text-[#43474c]">
          {item.tagline}
        </p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <ProductCategoryPills
              categories={item.categories}
              className="gap-2"
              pillClassName="rounded border-0 bg-[#f8fafc] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#43474c]"
            />
            {pricingLabel ? (
              <span className="rounded bg-[#eff6ff] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#0051d5]">
                {pricingLabel}
              </span>
            ) : !item.categories.length ? (
              <span className="rounded bg-[#f8fafc] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#43474c]">
                Product
              </span>
            ) : null}
          </div>
          <ProductPlacementLink
            product={item}
            sponsored={item.isSponsored}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0051d5] hover:underline"
          >
            View Project
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </ProductPlacementLink>
        </div>
      </div>
    </article>
  )
}

export function UserProductGrid({
  className,
  items,
}: {
  className?: string
  items: HomepageFeedItem[]
}) {
  return (
    <div
      className={cn(
        "grid gap-4",
        items.length > 1 && "md:grid-cols-2",
        className,
      )}
    >
      {items.map((item) => (
        <ProductCard key={item.id} item={item} />
      ))}
    </div>
  )
}

export function EmptyUserProductFeed() {
  return (
    <div className="rounded-lg border border-[#e2e8f0] bg-white p-8 text-center text-sm text-[#43474c]">
      No published products yet. Check back soon.
    </div>
  )
}
