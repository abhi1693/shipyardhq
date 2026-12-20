import Link from "next/link"

import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { USERS_PATH } from "@/lib/routes"
import { CategoryNavSkeleton } from "../CategoryNavSkeleton"
import { DiscoverySidebar } from "../DiscoverySidebar"
import { ProductRowsSkeleton } from "../browse/ProductRowsSkeleton"
import { MakerCardsSkeleton } from "./index/MakerCardsSkeleton"

function MakerProfileSkeleton() {
  return (
    <>
      <div className="makers-heading maker-profile-heading">
        <Skeleton radius="full" className="maker-avatar" />
        <div className="flex-1">
          <SkeletonLine className="w-5/6 max-w-72 text-[clamp(2rem,3vw,2.75rem)] leading-[1.12]" />
          <div className="maker-byline text-sm">
            <SkeletonLine className="w-36" />
            <SkeletonLine className="w-28" />
          </div>
        </div>
      </div>
      <SkeletonLine className="mb-3 w-44 text-[1.1rem]" />
      <div className="maker-latest">
        <div className="maker-work-label text-xs">
          <SkeletonLine className="w-24" />
          <SkeletonLine className="w-20" />
        </div>
        <div className="maker-latest-link">
          <Skeleton className="size-[54px] shrink-0" />
          <div className="flex-1">
            <SkeletonLine className="w-3/4 max-w-44 text-xl" />
            <SkeletonLine className="w-5/6 max-w-80 text-sm" />
            <SkeletonLine className="hidden w-1/3 text-sm max-sm:flex" />
          </div>
        </div>
        <div className="maker-latest-meta text-sm">
          <SkeletonLine className="w-32" />
          <SkeletonLine className="w-16" />
        </div>
      </div>
      <div className="browse-list">
        <ProductRowsSkeleton count={7} />
      </div>
    </>
  )
}

function FiltersSkeleton() {
  return (
    <div className="browse-refinements">
      <Skeleton className="browse-mobile-toggle h-[42px] w-[104px]" />
      <div className="browse-options">
        <div className="makers-filter-form">
          <SkeletonLine className="w-24 text-sm" />
          <Skeleton className="makers-search h-12" />
        </div>
        <div className="makers-category-filter">
          <CategoryNavSkeleton count={8} />
        </div>
      </div>
    </div>
  )
}

export function MakersSkeleton({ profile = false }: { profile?: boolean }) {
  return (
    <div
      className="makers-shell"
      data-maker-directory={profile ? undefined : true}
    >
      <DiscoverySidebar activePath={USERS_PATH}>
        {profile && <CategoryNavSkeleton />}
      </DiscoverySidebar>
      {!profile && (
        <div className="makers-intro">
          <header className="makers-heading">
            <h1>Meet the makers</h1>
          </header>
        </div>
      )}
      <div className="makers-main">
        {profile && (
          <Link href={USERS_PATH} className="maker-back">
            All makers
          </Link>
        )}
        <SkeletonRegion
          page
          label={profile ? "Loading maker and launches" : "Loading makers"}
        >
          {profile ? <MakerProfileSkeleton /> : <MakerCardsSkeleton />}
        </SkeletonRegion>
      </div>
      <div className="makers-rail" aria-hidden="true">
        {profile ? (
          <div className="maker-details">
            <SkeletonLine className="mb-2 w-40 max-w-full text-lg" />
            <SkeletonLine className="my-3 w-2/3 text-sm" />
            <SkeletonLine className="w-5/6 text-sm" />
          </div>
        ) : (
          <FiltersSkeleton />
        )}
      </div>
    </div>
  )
}
