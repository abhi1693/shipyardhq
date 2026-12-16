import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { ListingRowsSkeleton } from "@/components/templates/member/MemberLoading"

export default function AddProductLoading() {
  return (
    <SkeletonRegion label="Loading product setup">
      <div className="member-heading">
        <div className="w-96 max-w-full">
          <SkeletonLine className="w-44 text-[clamp(1.375rem,2vw,1.75rem)] leading-tight" />
          <SkeletonLine className="mt-1.5 text-sm" />
        </div>
        <SkeletonLine className="w-20 text-sm" />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
        <div className="member-panel">
          <div className="bg-[#e5f2eb] p-5 sm:p-7">
            <Skeleton className="my-1.5 h-4 w-48 max-w-full" tone="brand" />
            <SkeletonLine className="mt-2 w-80 max-w-full text-sm leading-6" />
            <SkeletonLine className="w-44 text-sm leading-6" />
          </div>
          <div className="space-y-2 p-5 sm:p-7">
            <SkeletonLine className="w-28 text-sm" />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Skeleton className="h-10 flex-auto" tone="soft" />
              <Skeleton className="h-10 sm:w-32" tone="brand" />
            </div>
            <SkeletonLine className="w-56 max-w-full text-xs" />
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t px-5 py-4 sm:px-7">
            {["w-20", "w-24", "w-28", "w-32"].map((width) => (
              <SkeletonLine className={`${width} text-sm`} key={width} />
            ))}
          </div>
        </div>
        <ListingRowsSkeleton rows={4} />
      </div>
    </SkeletonRegion>
  )
}
