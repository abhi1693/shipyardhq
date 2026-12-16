import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

export default function EditProductLoading() {
  return (
    <SkeletonRegion label="Loading product editor">
      <div className="member-heading mb-4!">
        <SkeletonLine className="w-56 max-w-full text-[clamp(1.375rem,2vw,1.75rem)] leading-tight" />
        <SkeletonLine className="w-24 text-sm" />
      </div>
      <div className="member-panel mb-5 flex flex-wrap items-center justify-between gap-2 p-2">
        <Skeleton className="h-10 w-[32rem] max-w-full" tone="soft" />
        <Skeleton className="ml-auto h-10 w-48" tone="brand" />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,32%)]">
        <div className="member-panel">
          <div className="border-b p-4">
            <SkeletonLine className="w-40" />
          </div>
          <div className="space-y-4 p-4 sm:p-5">
            {["w-24", "w-14", "w-16", "w-20"].map((width, i) => (
              <div key={width} className="space-y-1.5">
                <SkeletonLine className={`${width} text-sm`} />
                <div className="flex gap-2">
                  <Skeleton
                    className={i === 3 ? "h-56 flex-1" : "h-11 flex-1"}
                    tone="soft"
                  />
                  {i === 0 && <Skeleton className="w-28" tone="brand" />}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="member-panel space-y-4 p-5">
          <SkeletonLine className="w-32" />
          <Skeleton className="aspect-video" tone="soft" />
          <div className="flex items-center gap-3">
            <Skeleton className="size-12" />
            <div className="flex-1">
              <SkeletonLine className="w-32" />
              <SkeletonLine className="text-sm" />
            </div>
          </div>
          <div className="text-sm leading-6">
            <SkeletonLine />
            <SkeletonLine />
            <SkeletonLine className="w-3/5" />
          </div>
          <div className="border-t pt-4">
            <SkeletonLine className="w-2/3 text-sm" />
          </div>
          <Skeleton className="h-16" tone="soft" />
        </div>
      </div>
    </SkeletonRegion>
  )
}
