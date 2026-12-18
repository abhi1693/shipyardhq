import { SkeletonRegion } from "@/components/atoms/skeleton"
import {
  ListingRowsSkeleton,
  MemberHeadingSkeleton,
} from "@/components/templates/member/MemberLoading"

export default function ReviewLoading() {
  return (
    <SkeletonRegion label="Loading blog review" className="mx-auto max-w-3xl">
      <MemberHeadingSkeleton action={false} />
      <ListingRowsSkeleton />
    </SkeletonRegion>
  )
}
