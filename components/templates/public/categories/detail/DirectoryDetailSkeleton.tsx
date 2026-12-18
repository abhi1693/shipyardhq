import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { ProductRowsSkeleton } from "../../browse/ProductRowsSkeleton"
import styles from "./detail.module.css"
import "../../browse/product-rows.css"

export function DirectoryDetailSkeleton({
  kind,
}: {
  kind: "category" | "tag"
}) {
  const category = kind === "category"
  return (
    <div className={styles.page}>
      <SkeletonRegion page label={`Loading ${kind}`} className={styles.shell}>
        <div className={styles.intro}>
          <div className={styles.title}>
            <Skeleton className={styles.icon} />
            <SkeletonLine className="w-72 max-w-full text-[clamp(2rem,3vw,2.75rem)] leading-[1.12]" />
          </div>
          {category && (
            <div className="mt-3 max-[760px]:mt-2">
              <SkeletonLine className="w-96 max-w-full" />
              <SkeletonLine className="w-16 min-[445px]:hidden" />
            </div>
          )}
        </div>
        <div className={styles.feed}>
          <div className={styles.listHeading}>
            <SkeletonLine className="w-24 text-sm" />
            <div>
              <SkeletonLine className="ml-auto w-12 text-xs" />
            </div>
          </div>
          <div className="browse-list">
            <ProductRowsSkeleton showCategory={false} />
          </div>
        </div>
        <div className={styles.rail}>
          {category && (
            <div className={styles.sponsor}>
              <Skeleton
                className="h-[76px] max-[760px]:h-[68px]"
                tone="soft"
                radius="lg"
              />
            </div>
          )}
          <div className={styles.ad} data-public-ad-slot />
        </div>
      </SkeletonRegion>
    </div>
  )
}
