import { Skeleton, SkeletonRegion } from "@/components/atoms/skeleton"
export default function Loading() {
  return (
    <SkeletonRegion label="Loading directory submissions" className="space-y-5">
      <Skeleton className="h-5 w-36" />
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="h-24" tone="soft" />
      <div className="member-panel divide-y">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <Skeleton className="size-8" />
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="ml-auto h-6 w-24" tone="brand" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  )
}
