import { Skeleton, SkeletonLine } from "@/components/atoms/skeleton"

export function CategoryNavSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="edition-category-nav" aria-hidden="true">
      <SkeletonLine className="mx-2.5 mb-2 w-28 text-[11px]" />
      <ul>
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            className="flex items-center gap-2 px-2.5 py-1.5 text-sm leading-[1.35]"
          >
            <Skeleton className="size-4 shrink-0" />
            <SkeletonLine className={index % 3 ? "w-2/3" : "w-1/2"} />
          </li>
        ))}
      </ul>
    </div>
  )
}
