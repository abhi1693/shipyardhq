import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { CategoryNavSkeleton } from "../../CategoryNavSkeleton"
import { RankingsLayout, type RankingPeriod } from "../Rankings"

export function PeriodicLeaderboardSkeleton({
  period,
}: {
  period: RankingPeriod
}) {
  return (
    <RankingsLayout
      period={period}
      date={null}
      filters={
        <div className="browse-refinements" aria-hidden="true">
          <Skeleton className="browse-mobile-toggle h-[42px] w-[11.5rem]" />
          <div className="browse-options">
            <CategoryNavSkeleton count={16} />
          </div>
        </div>
      }
      sidebar={
        <div className="ranking-panel" aria-hidden="true">
          <SkeletonLine className="w-40 max-w-full text-lg" />
          <SkeletonLine className="mt-3 w-32 text-sm" />
          {Array.from({ length: period === "day" ? 5 : 3 }, (_, index) => (
            <Skeleton key={index} className="mt-2 h-6" tone="muted" />
          ))}
          <SkeletonLine className="mt-5 mb-2 w-24" />
        </div>
      }
    >
      <SkeletonRegion page label="Loading rankings">
        <div className="ranking-interval">
          <SkeletonLine className="w-40 text-[1.1rem]" />
          <SkeletonLine className="mt-1 w-5/6 max-w-lg text-sm" />
          <SkeletonLine className="hidden w-2/3 text-sm max-sm:flex" />
        </div>
        <ol className="ranking-list">
          {Array.from({ length: 9 }, (_, index) => (
            <li className="ranking-row" key={index}>
              <Skeleton className="mx-auto size-4" radius="full" />
              <Skeleton className="ranking-logo" />
              <div className="ranking-product">
                <SkeletonLine
                  className={index % 2 ? "w-1/2 max-w-44" : "w-2/3 max-w-36"}
                />
                <SkeletonLine className="w-5/6 max-w-80 text-sm" />
                <SkeletonLine className="hidden w-1/2 text-sm max-[520px]:flex" />
                <SkeletonLine className="mt-1 w-24 max-w-full text-xs" />
              </div>
            </li>
          ))}
        </ol>
      </SkeletonRegion>
    </RankingsLayout>
  )
}
