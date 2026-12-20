import { Skeleton, SkeletonRegion } from "@/components/atoms/skeleton"
import { MemberHeadingSkeleton } from "@/components/templates/member/MemberLoading"

export default function BlogLoading() {
  return (
    <SkeletonRegion label="Loading blog studio" className="@container">
      <MemberHeadingSkeleton subtitle />
      <div className="grid gap-5 @min-[800px]:grid-cols-[minmax(0,1.9fr)_minmax(280px,1fr)]">
        <div className="member-panel space-y-5 p-5">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-11" />
          <Skeleton className="h-24" tone="soft" />
          <Skeleton className="ml-auto h-10 w-36" tone="brand" />
        </div>
        <div className="member-panel space-y-5 p-5">
          <Skeleton className="h-6 w-28" />
          {[0, 1, 2, 3].map((step) => (
            <Skeleton key={step} className="h-10" tone="soft" />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  )
}
