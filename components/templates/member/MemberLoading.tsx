import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

export function MemberHeadingSkeleton({
  subtitle = false,
  action = true,
}: {
  subtitle?: boolean
  action?: boolean
}) {
  return (
    <div className="member-heading">
      <div className="min-w-0 max-w-full">
        <SkeletonLine
          className={`max-w-full text-[clamp(1.375rem,2vw,1.75rem)] leading-tight ${subtitle ? "w-64" : "w-36"}`}
        />
        {subtitle && <SkeletonLine className="mt-1.5 w-32 text-sm" />}
      </div>
      {action && <Skeleton className="h-10 w-36" tone="brand" />}
    </div>
  )
}

export function ListingRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="member-panel">
      <div className="member-panel-heading">
        <SkeletonLine className="w-32" />
        <SkeletonLine className="w-14 text-sm" />
      </div>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="member-listing">
          <Skeleton className="size-10 shrink-0" />
          <div className="min-w-0 flex-1">
            <SkeletonLine className="w-2/3 max-w-32 text-sm" />
            <SkeletonLine className="w-4/5 max-w-48 text-xs" />
          </div>
          <Skeleton className="h-6 w-16" tone="soft" />
        </div>
      ))}
    </div>
  )
}

export function MemberTrafficSkeleton() {
  return (
    <div className="member-panel">
      <div className="member-panel-heading">
        <SkeletonLine className="w-40" />
      </div>
      <dl className="member-metrics">
        {[0, 1, 2].map((index) => (
          <div key={index}>
            <dt>
              <SkeletonLine className="w-4/5 max-w-28" />
            </dt>
            <dd>
              <SkeletonLine className="w-2/3 max-w-24" />
            </dd>
            <dd className="text-xs">
              <SkeletonLine className="w-3/5 max-w-20" />
            </dd>
          </div>
        ))}
      </dl>
      <div className="member-panel-heading">
        <SkeletonLine className="w-28 text-sm" />
        <Skeleton className="h-8 w-32" tone="soft" />
      </div>
      <Skeleton className="mx-2 mb-4 h-[260px] sm:mx-4" tone="soft" />
    </div>
  )
}

function WorkspaceContent() {
  return (
    <>
      <MemberHeadingSkeleton />
      <ListingRowsSkeleton rows={6} />
    </>
  )
}

export default function MemberLoading() {
  return (
    <SkeletonRegion label="Loading workspace">
      <WorkspaceContent />
    </SkeletonRegion>
  )
}

// The session is still being checked. Never pre-render account data in this shell.
export function WorkspaceSkeleton() {
  return (
    <SkeletonRegion
      label="Loading workspace"
      className="member-shell flex h-svh overflow-clip"
    >
      <div className="hidden w-(--sidebar-width) shrink-0 bg-[#143932] md:block">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <Skeleton className="size-5 bg-white/20" />
          <Skeleton className="h-4 w-28 bg-white/20" />
        </div>
        <div className="p-6">
          <Skeleton className="mb-3 h-3 w-16 bg-white/20" />
          {["w-24", "w-20", "w-32", "w-16"].map((width) => (
            <div key={width} className="flex h-11 items-center gap-3">
              <Skeleton className="size-4 bg-white/20" />
              <Skeleton className={`h-3 bg-white/20 ${width}`} />
            </div>
          ))}
        </div>
      </div>
      <div className="member-workspace min-w-0 flex-1">
        <div className="flex h-16 items-center gap-4 border-b bg-white px-4 md:px-6">
          <Skeleton className="-ml-2 size-9" tone="soft" />
          <SkeletonLine className="w-28 text-sm sm:w-48" />
          <Skeleton className="ml-auto size-10" radius="full" />
        </div>
        <div className="p-4 md:p-6">
          <WorkspaceContent />
        </div>
      </div>
    </SkeletonRegion>
  )
}

export function LaunchPanelSkeleton() {
  return (
    <div className="member-panel space-y-3 p-5 sm:px-6">
      <SkeletonLine className="w-44 max-w-full text-[17px]" />
      <div className="space-y-2 text-sm">
        <SkeletonLine className="w-36" />
        <SkeletonLine className="w-11/12" />
      </div>
    </div>
  )
}
