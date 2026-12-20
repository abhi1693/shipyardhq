import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { ProductRowsSkeleton } from "../browse/ProductRowsSkeleton"

export function DirectorySkeleton({ guide = false }: { guide?: boolean }) {
  return (
    <div className="browse-page browse-loading" data-taxonomy-directory>
      <SkeletonRegion
        page
        label={guide ? "Loading submission guide" : "Loading directories"}
        className="browse-shell"
      >
        <div className="browse-intro">
          <SkeletonLine className="max-w-lg text-[clamp(2rem,3vw,2.75rem)] leading-[1.12]" />
          <SkeletonLine className="mt-3 w-4/5" />
          {!guide && (
            <>
              <Skeleton className="mt-5 h-10 w-4/5" />
              <Skeleton className="mt-4 h-11 w-full" tone="soft" />
            </>
          )}
        </div>
        <div className="browse-sidebar">
          <Skeleton
            className={guide ? "h-96" : "h-[640px]"}
            tone="muted"
            radius="lg"
          />
        </div>
        <div className="browse-results">
          {guide ? (
            <div className="grid gap-4">
              {[1, 2, 3].map((key) => (
                <div className="sd-panel" key={key}>
                  <SkeletonLine className="mb-3 w-44 text-lg" />
                  <SkeletonLine />
                  <SkeletonLine className="mt-2 w-3/4" />
                </div>
              ))}
            </div>
          ) : (
            <div className="browse-list">
              <ProductRowsSkeleton count={10} />
            </div>
          )}
        </div>
      </SkeletonRegion>
    </div>
  )
}
