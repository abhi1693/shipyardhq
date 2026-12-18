import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

export function HighlightsSkeleton() {
  return (
    <SkeletonRegion
      className="edition-sidebar-leaders"
      label="Loading weekly highlights"
    >
      <SkeletonLine className="w-32 text-[17px] leading-tight" />
      <ul className="edition-sidebar-list">
        {[1, 2, 3].map((rank) => (
          <li key={rank} className="edition-sidebar-product mx-2.5 my-[9px]">
            <Skeleton className="size-[34px]" />
            <div>
              <SkeletonLine className="w-4/5 text-[15px] leading-tight" />
              <SkeletonLine className="mt-0.5 w-1/2 text-xs" />
            </div>
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  )
}

export function LaunchEditionSkeleton() {
  return (
    <SkeletonRegion label="Loading launches" className="contents">
      <div className="edition-feed-heading" id="launch-board">
        <SkeletonLine className="w-64 max-w-full text-[clamp(28px,2.3vw,36px)] leading-[1.1]" />
        <SkeletonLine className="w-24 text-[13px]" />
      </div>
      <ul className="edition-rows">
        {Array.from({ length: 10 }, (_, index) => (
          <li className="edition-row" key={index}>
            <Skeleton className="edition-logo size-11" radius="lg" />
            <div>
              <SkeletonLine
                className={index % 2 ? "w-2/3 max-w-36" : "w-4/5 max-w-48"}
              />
              <SkeletonLine className="w-5/6 max-w-80 text-sm" />
              <SkeletonLine className="mt-1 w-24 max-w-full text-xs" />
            </div>
            <SkeletonLine className="w-14 text-sm" />
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  )
}
