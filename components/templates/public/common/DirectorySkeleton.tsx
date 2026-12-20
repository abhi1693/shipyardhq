import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import styles from "../categories/category-directory.module.css"

export function DirectorySkeleton({ kind }: { kind: "categories" | "tags" }) {
  const categories = kind === "categories"
  return (
    <SkeletonRegion page label={`Loading ${kind}`} className="contents">
      {categories && (
        <div className={styles.intro}>
          <SkeletonLine className="w-96 max-w-full" />
          <SkeletonLine className="w-24 min-[445px]:hidden" />
        </div>
      )}
      <div className={styles.search}>
        <Skeleton className="size-[18px]" radius="full" />
        <SkeletonLine className="w-40" />
      </div>
      <div className={styles.directory}>
        <div className={styles.toolbar}>
          <SkeletonLine className="w-24" />
          {categories && (
            <div className={styles.filter}>
              <Skeleton className="h-4 w-28" />
            </div>
          )}
        </div>
        <ul className={styles.list}>
          {Array.from({ length: 16 }, (_, i) => (
            <li key={i}>
              <div className={styles.row}>
                <Skeleton className="size-10" radius="lg" />
                <div>
                  <SkeletonLine className={i % 2 ? "w-1/2" : "w-3/4"} />
                  {categories && (
                    <>
                      <SkeletonLine className="w-11/12 text-sm" />
                      <SkeletonLine className="w-2/3 text-sm min-[631px]:hidden" />
                    </>
                  )}
                </div>
                <div className="grid justify-items-end">
                  <SkeletonLine className="w-6 text-sm" />
                  <SkeletonLine className="w-12 text-xs" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {categories && (
        <div className={styles.rail}>
          <div className={styles.ranking}>
            <SkeletonLine className="w-40 text-lg" />
            <SkeletonLine className="mt-1 w-32 text-sm max-[760px]:hidden" />
            <ol>
              {Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="py-2 text-sm">
                  <SkeletonLine className="w-4/5" />
                  <Skeleton
                    className="mt-1.5 h-1 max-[760px]:hidden"
                    tone="brand"
                  />
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </SkeletonRegion>
  )
}
