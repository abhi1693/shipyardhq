import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

export default function UpgradeLoading() {
  return (
    <SkeletonRegion
      label="Loading plans and sponsorships"
      className="upgrade-page"
    >
      <div className="member-heading">
        <div className="w-80 max-w-full">
          <SkeletonLine className="w-64 max-w-full text-[clamp(1.375rem,2vw,1.75rem)] leading-tight" />
          <SkeletonLine className="mt-1.5" />
        </div>
        <SkeletonLine className="w-24" />
      </div>
      <div className="upgrade-layout">
        <div className="min-w-0 space-y-6">
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SkeletonLine className="w-24 text-lg" />
              <Skeleton className="h-9 w-48" />
            </div>
            <div className="upgrade-plans">
              {[0, 1, 2].map((i) => (
                <div key={i} className="upgrade-choice">
                  <SkeletonLine className="w-24 max-w-full text-base" />
                  <SkeletonLine className="w-24 text-xl" />
                  <div className="upgrade-offer-copy">
                    <SkeletonLine className="w-3/4" />
                    <div className="upgrade-benefits">
                      <SkeletonLine />
                      <SkeletonLine className="w-2/3" />
                      <SkeletonLine className="w-5/6" />
                      <SkeletonLine className="w-3/4" />
                      <SkeletonLine className="w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="space-y-3">
            <SkeletonLine className="w-48 text-lg" />
            <SkeletonLine className="w-3/5" />
            <div className="member-panel divide-y">
              <div className="px-4 py-3">
                <SkeletonLine className="w-44" />
              </div>
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="upgrade-slot">
                  <SkeletonLine className="mr-auto w-2/5" />
                  <div>
                    <SkeletonLine className="w-14" />
                    <SkeletonLine className="w-10 text-xs" />
                  </div>
                  <Skeleton className="size-4" />
                </div>
              ))}
            </div>
          </section>
        </div>
        <div className="member-panel">
          <div className="border-b bg-[#f2f7f4] p-4">
            <SkeletonLine className="mb-3 w-28 text-xs" />
            <div className="flex items-center gap-3">
              <Skeleton className="size-11" />
              <div className="flex-1">
                <SkeletonLine className="w-3/4" />
                <SkeletonLine />
              </div>
            </div>
          </div>
          <div className="space-y-4 p-5">
            <SkeletonLine className="w-36 text-lg" />
            <SkeletonLine className="w-4/5" />
            <SkeletonLine className="w-20 text-xs" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}
