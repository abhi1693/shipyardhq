import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

export default function DraftLoading() {
  return (
    <SkeletonRegion label="Loading draft" className="listing-editor">
      <div className="flex flex-wrap items-center gap-2">
        <SkeletonLine className="mr-auto w-52 text-xl" />
        <div className="flex items-center gap-2 max-sm:w-full">
          <Skeleton className="mr-auto size-9 sm:w-28" tone="soft" />
          <Skeleton className="h-9 w-24" tone="soft" />
          <Skeleton className="h-9 w-28" tone="brand" />
        </div>
      </div>
      <div className="listing-body">
        <section className="member-panel p-4 pb-1 sm:p-5 sm:pb-1">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 sm:size-14" />
            <div className="min-w-0 flex-1">
              <SkeletonLine className="w-36 max-w-full text-lg sm:text-xl" />
              <SkeletonLine className="hidden w-2/3 text-sm sm:flex" />
            </div>
            <Skeleton className="h-8 w-16" tone="soft" />
          </div>
          <SkeletonLine className="mt-1 w-4/5 text-sm sm:hidden" />
          <div className="my-4 text-sm leading-6">
            <SkeletonLine />
            <SkeletonLine className="w-4/5" />
            <SkeletonLine className="w-2/3 sm:hidden" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {[0, 1].map((i) => (
              <div key={i}>
                <Skeleton className="aspect-video max-h-64" tone="soft" />
                <SkeletonLine className="mx-auto mt-2 w-20 text-[13px]" />
              </div>
            ))}
          </div>
          <div className="mt-5 divide-y border-t">
            {Array.from({ length: 4 }, (_, i) => (
              <div
                className="listing-detail grid items-center gap-x-3 gap-y-1 py-3.5 text-sm"
                key={i}
              >
                <Skeleton className="size-4" />
                <SkeletonLine className="w-32" />
                <div className="listing-value">
                  <SkeletonLine className="ml-auto w-20 text-[13px] max-sm:ml-0" />
                </div>
              </div>
            ))}
          </div>
        </section>
        <div className="member-panel self-start p-4 text-sm">
          <SkeletonLine className="w-24" />
          <Skeleton className="my-2 h-10" />
          <SkeletonLine />
          <SkeletonLine className="w-3/4" />
          <div className="mt-4 space-y-2 border-t pt-4">
            <SkeletonLine className="w-32" />
            <Skeleton className="h-2" tone="brand" />
            {Array.from({ length: 7 }, (_, i) => (
              <SkeletonLine key={i} className="w-2/3 leading-7" />
            ))}
            <Skeleton className="h-32" tone="soft" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}
