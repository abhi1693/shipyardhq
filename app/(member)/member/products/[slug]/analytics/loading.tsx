import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { MemberTrafficSkeleton } from "@/components/templates/member/MemberLoading"

export default function ProductAnalyticsLoading() {
  return (
    <SkeletonRegion label="Loading product analytics">
      <div className="member-heading">
        <div className="max-w-full">
          <SkeletonLine className="w-44 text-[clamp(1.375rem,2vw,1.75rem)] leading-tight" />
          <SkeletonLine className="mt-1.5 w-64 max-w-full text-sm" />
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-3">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-9 w-36" tone="soft" />
        </div>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(340px,30%)]">
        <div className="min-w-0 space-y-5">
          <MemberTrafficSkeleton />
          <div className="member-panel flex items-center justify-between gap-4 p-5">
            <div className="min-w-0 flex-1">
              <SkeletonLine className="w-36 max-w-full" />
              <SkeletonLine className="mt-1 w-72 max-w-full text-sm leading-6" />
            </div>
            <Skeleton className="h-9 w-28" tone="soft" />
          </div>
        </div>
        <div className="member-panel divide-y">
          <div className="member-panel-heading">
            <SkeletonLine className="w-32" />
            <Skeleton className="h-8 w-16" tone="soft" />
          </div>
          {Array.from({ length: 10 }, (_, i) => (
            <div
              key={i}
              className="flex justify-between px-4 py-2.5 text-sm first-of-type:bg-[#f5f9f6]"
            >
              <SkeletonLine className="w-14" />
              <SkeletonLine className="w-10" />
              <SkeletonLine className="w-10" />
            </div>
          ))}
          <div className="bg-[#f5f9f6] px-5 py-4">
            <SkeletonLine className="w-3/4 text-sm" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}
