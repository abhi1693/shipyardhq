import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { ProductProfileLayout } from "./ProductProfileLayout"

function ProductStorySkeleton() {
  return (
    <div className="profile-story">
      <div>
        <Skeleton className="profile-gallery-frame" />
        <div className="profile-gallery-bar">
          <SkeletonLine className="w-16" />
          <div className="profile-thumbnails overflow-hidden">
            {[1, 2, 3, 4, 5, 6, 7].map((index) => (
              <Skeleton key={index} className="profile-thumbnail" />
            ))}
          </div>
        </div>
      </div>
      <div className="profile-section">
        <SkeletonLine className="w-3/5 max-w-56 text-[21px] leading-[1.3]" />
        <div className="prose mt-[9px] max-w-prose">
          <p>
            <SkeletonLine />
            <SkeletonLine className="w-11/12" />
            <SkeletonLine className="w-3/4" />
          </p>
        </div>
      </div>
    </div>
  )
}

function ProductSidebarSkeleton() {
  return (
    <div className="profile-side">
      <div className="rounded-[10px] border border-[#e1e7e9] px-[17px] py-4">
        <SkeletonLine className="w-24 text-[11px]" />
        <SkeletonLine className="mt-4 w-4/5 text-lg" />
      </div>
      <div className="profile-facts">
        <SkeletonLine className="w-36 text-[21px] leading-[1.3]" />
        <dl>
          {[1, 2, 3, 4, 5, 6].map((index) => (
            <div key={index}>
              <dt>
                <SkeletonLine className="w-16" />
              </dt>
              <dd>
                <SkeletonLine className={index % 2 ? "w-16" : "w-24"} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <SkeletonLine className="mt-4 w-16 text-sm" />
    </div>
  )
}

export function PublicProductDetailSkeleton() {
  return (
    <ProductProfileLayout loading>
      <SkeletonRegion label="Loading product">
        <div className="profile-intro">
          <Skeleton className="profile-logo" />
          <div className="profile-identity flex-1">
            <SkeletonLine className="profile-title-placeholder w-4/5 max-w-72" />
            <p>
              <SkeletonLine className="w-11/12 max-w-[26rem]" />
              <SkeletonLine className="hidden w-1/3 max-[520px]:flex" />
            </p>
          </div>
          <Skeleton className="profile-visit w-32 shrink-0 max-[680px]:w-28">
            <span className="block h-lh" />
          </Skeleton>
        </div>
        <div className="profile-columns">
          <ProductStorySkeleton />
          <ProductSidebarSkeleton />
        </div>
      </SkeletonRegion>
    </ProductProfileLayout>
  )
}
