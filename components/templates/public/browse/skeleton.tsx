import { Skeleton } from "@/components/atoms/skeleton"

export function BrowsePageSkeleton() {
  return (
    <div data-browse-directory className="browse-page" aria-hidden="true">
      <div className="browse-shell">
        <div className="browse-intro">
          <Skeleton className="mb-5 h-12 w-64" tone="muted" />
          <Skeleton className="h-11 w-full" tone="soft" />
        </div>
        <div className="browse-results space-y-px">
          {Array.from({ length: 12 }, (_, index) => (
            <Skeleton key={index} className="h-[62px] w-full" tone="soft" />
          ))}
        </div>
        <aside className="browse-sidebar">
          <Skeleton className="browse-weekly h-48" tone="soft" />
        </aside>
      </div>
    </div>
  )
}
