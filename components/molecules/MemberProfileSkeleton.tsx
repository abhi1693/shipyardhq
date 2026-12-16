import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

export function ProviderOptionsSkeleton({
  connected = 0,
}: {
  connected?: number
}) {
  return (
    <div className="grid gap-3 border-t p-5 sm:grid-cols-2">
      <Skeleton className="h-10" tone="soft" />
      {connected === 0 && <Skeleton className="h-10" tone="soft" />}
    </div>
  )
}

export function MemberProfileSkeleton() {
  return (
    <SkeletonRegion label="Loading account settings">
      <div className="member-heading">
        <SkeletonLine className="w-56 max-w-full text-[clamp(1.375rem,2vw,1.75rem)] leading-tight" />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(17rem,0.7fr)_minmax(0,1.3fr)]">
        <div className="member-panel xl:row-span-3">
          <div className="member-panel-heading border-b">
            <SkeletonLine className="w-16" />
            <Skeleton className="h-9 w-24" tone="soft" />
          </div>
          <div className="space-y-5 p-5">
            <div className="flex items-center gap-4">
              <Skeleton className="size-16" radius="full" />
              <SkeletonLine className="w-28 text-sm" />
            </div>
            <div className="space-y-1">
              <SkeletonLine className="w-36" />
              <SkeletonLine className="w-48 max-w-full text-sm" />
              <SkeletonLine className="mt-3 w-44 text-xs" />
            </div>
          </div>
        </div>
        <div className="member-panel">
          <div className="member-panel-heading border-b">
            <SkeletonLine className="w-28" />
            <Skeleton className="h-9 w-24" tone="soft" />
          </div>
          <div className="flex items-center gap-2 px-5 py-4">
            <SkeletonLine className="w-40 text-sm" />
            <Skeleton className="h-6 w-16" tone="soft" />
          </div>
        </div>
        <div className="member-panel">
          <div className="member-panel-heading">
            <SkeletonLine className="w-40" />
          </div>
          <ProviderOptionsSkeleton />
        </div>
        <div className="member-panel member-panel-heading">
          <div>
            <SkeletonLine className="w-32" />
            <SkeletonLine className="mt-1 w-64 max-w-full text-sm" />
          </div>
          <Skeleton className="h-9 w-32" tone="soft" />
        </div>
      </div>
    </SkeletonRegion>
  )
}
