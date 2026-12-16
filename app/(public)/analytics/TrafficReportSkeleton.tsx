import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { reportPresets } from "@/lib/analytics/publicReportRange"

export function TrafficReportSkeleton() {
  return (
    <SkeletonRegion page label="Loading traffic report">
      <div className="traffic-filters">
        <div className="traffic-filter-period">
          <SkeletonLine className="w-36 text-sm" />
          <div className="traffic-period-options">
            {reportPresets.map(({ value }) => (
              <Skeleton
                key={value}
                className="h-[35px] w-20 max-w-full max-[740px]:h-10 max-[740px]:w-full"
              />
            ))}
          </div>
        </div>
        <SkeletonLine className="w-72 max-w-full text-[0.84rem]" />
      </div>
      <div className="traffic-overview">
        <div className="traffic-summary">
          <SkeletonLine className="traffic-period w-36" />
          <h2>
            <SkeletonLine className="w-32" />
          </h2>
          <div className="traffic-total">
            <SkeletonLine className="w-1/2" />
          </div>
          <div className="traffic-featured-share">
            <SkeletonLine />
            <SkeletonLine className="w-3/4" />
          </div>
        </div>
        <div className="traffic-trend">
          <h2>
            <SkeletonLine className="w-36" />
          </h2>
          <Skeleton className="traffic-plot" tone="soft" />
        </div>
      </div>
      <div className="traffic-highlights">
        {[1, 2].map((key) => (
          <div key={key}>
            <h2>
              <SkeletonLine className="w-24" />
            </h2>
            <p>
              <SkeletonLine className="w-44" />
            </p>
          </div>
        ))}
      </div>
      <div className="traffic-pair">
        {[1, 2].map((key) => (
          <div key={key} className="traffic-panel">
            <header>
              <h2>
                <SkeletonLine className="w-3/5" />
              </h2>
            </header>
            {[1, 2, 3, 4].map((row) => (
              <div
                className="mt-5 flex items-center justify-between gap-3"
                key={row}
              >
                <SkeletonLine className={row % 2 ? "w-1/3" : "w-2/5"} />
                <Skeleton className="h-2 flex-1" tone="muted" />
                <SkeletonLine className="w-12" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </SkeletonRegion>
  )
}
