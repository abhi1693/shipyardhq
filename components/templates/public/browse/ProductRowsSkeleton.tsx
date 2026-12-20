import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

type RowsProps = { count?: number; showCategory?: boolean }

export function ProductRowsSkeleton({
  count = 11,
  showCategory = true,
}: RowsProps) {
  return Array.from({ length: count }, (_, index) => (
    <div className="browse-row" key={index}>
      <div className="browse-product">
        <Skeleton className="browse-logo" />
        <div className="min-w-0 flex-1">
          <SkeletonLine
            className={index % 2 ? "w-2/3 max-w-32" : "w-4/5 max-w-44"}
          />
          <SkeletonLine
            className={
              index % 3 ? "w-5/6 max-w-80 text-sm" : "w-3/5 max-w-64 text-sm"
            }
          />
          {!showCategory && (
            <SkeletonLine className="hidden w-2/3 text-xs max-[520px]:flex" />
          )}
        </div>
      </div>
      {showCategory && (
        <div className="browse-category w-3/4">
          <SkeletonLine />
        </div>
      )}
      <div className="browse-price">
        <SkeletonLine className="w-14" />
      </div>
    </div>
  ))
}

export function MoreProductsSkeleton({ count = 5, showCategory }: RowsProps) {
  return (
    <SkeletonRegion label="Loading more products" className="contents">
      <ProductRowsSkeleton
        count={Math.min(count, 8)}
        showCategory={showCategory}
      />
    </SkeletonRegion>
  )
}
