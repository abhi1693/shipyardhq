import { Skeleton, SkeletonLine } from "@/components/atoms/skeleton"

export function MakerCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className="makers-grid">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="maker-card">
          <div className="maker-identity">
            <Skeleton radius="full" className="size-[52px]" />
            <div className="grid gap-0.5">
              <SkeletonLine className={index % 2 ? "w-36" : "w-28"} />
              <SkeletonLine className="w-20 text-sm" />
            </div>
          </div>
          <div className="maker-work">
            <div className="maker-launch-caption text-xs">
              <SkeletonLine className="w-20" />
              <SkeletonLine className="w-16" />
            </div>
            <div className="maker-launch-link">
              <Skeleton className="size-[38px] shrink-0" />
              <div className="maker-launch-copy flex-1">
                <SkeletonLine className="w-1/2 leading-[1.35]" />
                <SkeletonLine className="w-5/6 text-sm" />
                <SkeletonLine className="hidden w-2/5 text-sm max-sm:flex" />
              </div>
            </div>
          </div>
          <div className="maker-other-launches pt-2">
            <SkeletonLine className="w-24" />
          </div>
        </li>
      ))}
    </ul>
  )
}
