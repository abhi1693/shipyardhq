import "./browse-directory.css"
import "./product-rows.css"
import { CarbonResourceHints } from "@/components/atoms/carbon-resource-hints"
import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { ProductRowsSkeleton } from "./ProductRowsSkeleton"

function FiltersSkeleton() {
  return (
    <div className="browse-refinements">
      <Skeleton className="browse-mobile-toggle h-[42px] w-36" />
      <div className="browse-options">
        {["h-9", "h-5", "h-20", "h-16", "h-16", "h-16", "h-12"].map(
          (height, i) => (
            <div key={i} className="browse-facet">
              <SkeletonLine className="mb-2 w-24 text-sm" />
              <Skeleton className={height} tone="soft" />
            </div>
          ),
        )}
      </div>
    </div>
  )
}

export function BrowsePageSkeleton({
  taxonomy = false,
}: { taxonomy?: boolean } = {}) {
  return (
    <div
      data-browse-directory={!taxonomy || undefined}
      data-taxonomy-directory={taxonomy || undefined}
      className="browse-page browse-loading"
    >
      <CarbonResourceHints />
      <SkeletonRegion page label="Loading products" className="browse-shell">
        <div className="browse-intro">
          <div className="flex items-center gap-3">
            {taxonomy && (
              <Skeleton
                className="size-9 shrink-0 min-[761px]:size-[46px]"
                radius="lg"
              />
            )}
            <SkeletonLine className="w-80 max-w-full text-[clamp(2rem,3vw,2.75rem)] leading-[1.12]" />
          </div>
          {taxonomy && <SkeletonLine className="mt-3 w-96 max-w-full" />}
          <div className="browse-search mt-5 max-[600px]:mt-3.5">
            <Skeleton className="size-[18px] shrink-0" radius="full" />
            <SkeletonLine className="w-60 max-w-full text-sm" />
          </div>
        </div>
        <div className="browse-sidebar">
          {!taxonomy && (
            <div className="browse-weekly">
              <SkeletonLine className="mb-2 w-24 text-sm" />
              <SkeletonLine className="w-40 max-w-full text-xl" />
              <SkeletonLine className="mt-1 w-24 text-sm" />
            </div>
          )}
          <FiltersSkeleton />
        </div>
        <div className="browse-results">
          <div className="browse-list-heading">
            <SkeletonLine className="w-24 text-sm" />
            <SkeletonLine className="browse-category-heading w-16" />
            <SkeletonLine className="ml-auto w-12" />
          </div>
          <div className="browse-list">
            <ProductRowsSkeleton />
          </div>
        </div>
      </SkeletonRegion>
    </div>
  )
}
