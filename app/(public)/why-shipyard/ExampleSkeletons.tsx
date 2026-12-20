import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

export function EvidenceSkeleton() {
  return (
    <SkeletonRegion
      className="why-evidence"
      label="Loading directory statistics"
    >
      <div className="grid gap-1">
        <strong>
          <SkeletonLine className="w-16" />
        </strong>
        <SkeletonLine className="w-24 text-sm" />
      </div>
      <div className="ml-4 grid gap-1 border-l pl-4">
        <strong>
          <SkeletonLine className="w-20" />
        </strong>
        <SkeletonLine className="w-24 text-sm" />
        <SkeletonLine className="w-32 max-w-full text-xs" />
      </div>
    </SkeletonRegion>
  )
}

export function ListingExampleSkeleton() {
  return (
    <SkeletonRegion className="why-example" label="Loading a product example">
      <Skeleton className="why-art" radius="none" tone="muted" />
      <div className="why-listing">
        <div className="why-product">
          <Skeleton className="why-logo" />
          <div className="min-w-0 flex-1">
            <SkeletonLine className="w-28 text-sm" />
            <SkeletonLine className="w-4/5 max-w-48 text-[1.35rem] leading-tight" />
          </div>
        </div>
        <p>
          <SkeletonLine className="w-11/12" />
          <SkeletonLine className="hidden w-1/3 max-[1279px]:flex" />
        </p>
        <div className="why-listing-meta">
          <Skeleton className="h-7 w-1/3" />
          <Skeleton className="h-7 w-1/5" />
          <Skeleton className="h-7 w-1/4" />
        </div>
        <SkeletonLine className="mt-4 w-36 text-sm" />
      </div>
    </SkeletonRegion>
  )
}

export function MakerExampleSkeleton() {
  return (
    <SkeletonRegion
      label="Loading a maker profile"
      className="why-maker-example"
    >
      <SkeletonLine className="w-2/3 text-[1.35rem]" />
      <p>
        <SkeletonLine className="w-1/2" />
      </p>
      <p>
        <SkeletonLine className="w-4/5" />
      </p>
    </SkeletonRegion>
  )
}

export function DiscoveryPathSkeleton() {
  return (
    <article aria-hidden="true">
      <div className="-ml-8 flex items-center gap-3">
        <Skeleton className="size-5" />
        <SkeletonLine className="w-3/5 text-xl" />
      </div>
      <p>
        <SkeletonLine />
        <SkeletonLine className="w-2/3" />
      </p>
      <SkeletonLine className="w-40 max-w-full text-sm" />
    </article>
  )
}
