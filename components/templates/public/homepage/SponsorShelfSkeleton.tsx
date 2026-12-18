import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { weeklySponsorSlots } from "@/lib/homepage/feed-constants"

export function SponsorShelfSkeleton() {
  return (
    <section className="edition-shelf">
      <div className="edition-section-heading">
        <h2>Weekly sponsorships</h2>
      </div>
      <SkeletonRegion
        label="Loading weekly sponsors"
        className="edition-sponsor-grid"
      >
        {Array.from({ length: weeklySponsorSlots }, (_, index) => (
          <div className="edition-sponsor-card" key={index}>
            <Skeleton className="edition-card-art" radius="none" tone="muted" />
            <div className="edition-card-body">
              <span className="edition-card-logo">
                <Skeleton as="span" className="size-4/5" />
              </span>
              <strong>
                <SkeletonLine className="w-3/4" />
              </strong>
              <p>
                <SkeletonLine className="w-5/6" />
              </p>
              <small className="edition-card-footer">
                <SkeletonLine className="w-1/2" />
              </small>
            </div>
          </div>
        ))}
      </SkeletonRegion>
    </section>
  )
}
