import { Skeleton } from "@/components/atoms/skeleton"

export default function OverviewLoading() {
  return (
    <div role="status" aria-label="Loading overview">
      <div className="member-heading">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56 max-w-full" />
          <Skeleton className="h-5 w-36" tone="soft" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid gap-6">
          <Skeleton className="h-[29rem]" tone="soft" />
          <Skeleton className="h-60" tone="soft" />
        </div>
        <Skeleton className="h-72" tone="soft" />
      </div>
    </div>
  )
}
