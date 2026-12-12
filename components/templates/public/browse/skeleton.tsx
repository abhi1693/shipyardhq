import "./browse-directory.css"
import { CarbonResourceHints } from "@/components/atoms/carbon-resource-hints"
import { Skeleton } from "@/components/atoms/skeleton"

export function BrowsePageSkeleton() {
  return (
    <div data-browse-directory className="browse-page browse-loading">
      <CarbonResourceHints />
      <span className="sr-only" role="status">
        Loading products…
      </span>
      <div className="browse-shell" aria-hidden="true">
        <div className="browse-intro">
          <Skeleton className="mb-5 h-12 w-64" tone="muted" />
          <Skeleton className="h-11 w-full" tone="soft" />
        </div>
        <div className="browse-results space-y-px">
          <Skeleton className="mb-2 h-5 w-24" tone="muted" />
          {Array.from({ length: 12 }, (_, index) => (
            <Skeleton key={index} className="h-[70px] w-full" tone="soft" />
          ))}
        </div>
        <aside className="browse-sidebar">
          <Skeleton className="browse-weekly h-48" tone="soft" />
          <Skeleton className="browse-refinements h-11" tone="soft" />
        </aside>
      </div>
    </div>
  )
}
