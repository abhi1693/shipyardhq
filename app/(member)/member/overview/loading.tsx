import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import {
  ListingRowsSkeleton,
  MemberHeadingSkeleton,
  MemberTrafficSkeleton,
} from "@/components/templates/member/MemberLoading"

export default function OverviewLoading() {
  return (
    <SkeletonRegion label="Loading overview">
      <MemberHeadingSkeleton subtitle />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(21rem,28%)]">
        <div className="grid min-w-0 gap-5">
          <div className="member-panel member-panel-heading">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10" />
              <div>
                <SkeletonLine className="w-36" />
                <SkeletonLine className="w-40 text-sm" />
              </div>
            </div>
            <Skeleton className="h-9 w-40" tone="soft" />
          </div>
          <MemberTrafficSkeleton />
          <ListingRowsSkeleton />
        </div>
        <ListingRowsSkeleton />
      </div>
    </SkeletonRegion>
  )
}
