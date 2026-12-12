import { Skeleton } from "@/components/atoms/skeleton"
import { ProductProfileLayout } from "./ProductProfileLayout"

export function PublicProductDetailSkeleton() {
  return (
    <ProductProfileLayout>
      <div aria-busy="true" aria-label="Loading product">
        <header className="profile-intro">
          <Skeleton className="profile-logo" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-4 w-48" />
          </div>
        </header>
        <div className="profile-columns">
          <div className="space-y-5">
            <Skeleton className="profile-gallery-frame" />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="space-y-5">
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      </div>
    </ProductProfileLayout>
  )
}
