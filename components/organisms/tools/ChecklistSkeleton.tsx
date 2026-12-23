import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

import { categories, checks } from "@/lib/tools/audit-checklist"

const widths = ["w-3/5", "w-2/3", "w-1/2", "w-3/4"]

export function ChecklistSkeleton({ id }: { id?: string }) {
  return (
    <SkeletonRegion label="Loading checklist">
      <div id={id} data-tool-input className="space-y-5">
        <div className="flex justify-between gap-4">
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-10 w-1/3" />
        </div>

        <Skeleton className="h-1.5" />
        <div className="flex justify-between gap-4">
          <SkeletonLine className="w-2/3" />
          <Skeleton className="h-9 w-1/4" />
        </div>
        {categories.map((category) => (
          <div key={category}>
            <SkeletonLine className="mb-3 w-24" />
            {checks
              .filter((item) => item.category === category)
              .map((item, i) => (
                <div
                  key={item.id}
                  className="flex h-16 items-center gap-3 border-t sm:h-12"
                >
                  <Skeleton className="size-5" />
                  <SkeletonLine className={widths[i % widths.length]} />
                </div>
              ))}
          </div>
        ))}
      </div>
    </SkeletonRegion>
  )
}
