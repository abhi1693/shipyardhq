import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import {
  LaunchPanelSkeleton,
  MemberTrafficSkeleton,
} from "@/components/templates/member/MemberLoading"
import styles from "./details.module.css"

export default function ProductDetailsLoading() {
  return (
    <SkeletonRegion label="Loading product details" className={styles.page}>
      <div className={styles.header}>
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Skeleton className="size-14 shrink-0 sm:size-16" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <SkeletonLine className="w-40 text-2xl leading-tight sm:text-[30px]" />
              <Skeleton className="h-6 w-20" tone="soft" />
            </div>
            <SkeletonLine className="mt-1 w-80 max-w-full text-sm" />
            <SkeletonLine className="w-1/3 text-sm sm:hidden" />
          </div>
        </div>
        <div className={styles.actions}>
          {["w-[124px]", "w-[120px]", "w-40", "w-36"].map((width, i) => (
            <Skeleton
              key={width}
              className={`h-10 @max-[640px]/product:w-full ${width}`}
              tone={i === 1 ? "brand" : "soft"}
            />
          ))}
        </div>
      </div>
      <div className={styles.layout}>
        <div className="grid min-w-0 content-start gap-5">
          <div className={`member-panel p-5 sm:p-6 ${styles.listing}`}>
            <div className={styles.snapshot}>
              <div className={styles.gallery}>
                <Skeleton
                  className="aspect-video w-full"
                  tone="soft"
                  radius="lg"
                />
                <div className="profile-gallery-bar">
                  <div className="profile-thumbnails">
                    {Array.from({ length: 7 }, (_, i) => (
                      <Skeleton key={i} className="profile-thumbnail" />
                    ))}
                  </div>
                </div>
              </div>
              <div className="min-w-0">
                <SkeletonLine className={`w-36 ${styles.title}`} />
                <dl className="mt-2 divide-y text-sm">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div
                      className="flex items-start justify-between gap-3 py-2.5"
                      key={i}
                    >
                      <dt>
                        <SkeletonLine className="w-20" />
                      </dt>
                      <dd>
                        <SkeletonLine className={i % 2 ? "w-16" : "w-28"} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className={styles.about}>
                <SkeletonLine className={`w-28 ${styles.title}`} />
                <div className="text-sm leading-6">
                  <SkeletonLine />
                  <SkeletonLine />
                  <SkeletonLine className="w-4/5" />
                </div>
                <div className="flex gap-2">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-6 w-24" tone="soft" />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <MemberTrafficSkeleton />
        </div>
        <div className={styles.sidebar}>
          <LaunchPanelSkeleton />
          <div className="member-panel p-5 sm:px-6">
            <div className="flex items-center justify-between">
              <SkeletonLine className="w-28 text-lg" />
              <Skeleton className="h-8 w-24" tone="soft" />
            </div>
            <SkeletonLine className="mt-3 w-4/5 text-sm" />
          </div>
          <div className={`member-panel ${styles.offer}`}>
            <Skeleton className="h-[104px]" tone="brand" radius="none" />
            <div className="p-5 text-sm leading-6 sm:px-6">
              <SkeletonLine />
              <SkeletonLine className="w-2/3" />
              <Skeleton className="mt-4 h-10" tone="brand" />
            </div>
          </div>
          <div className="member-panel flex h-20 items-center gap-3 px-6">
            <Skeleton className="size-5" />
            <div className="flex-1">
              <SkeletonLine className="w-32 text-sm" />
              <SkeletonLine className="w-24 text-xs" />
            </div>
            <SkeletonLine className="w-16 text-sm" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}
