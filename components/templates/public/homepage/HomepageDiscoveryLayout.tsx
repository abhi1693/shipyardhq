import { Suspense } from "react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { HOME_PATH } from "@/lib/routes"
import { CategoryNavSkeleton } from "../CategoryNavSkeleton"
import { DiscoverySidebar } from "../DiscoverySidebar"

export function HomepageDiscoveryLayout({
  categories,
  children,
  sponsors,
  sponsorOverflow,
  hero,
  highlights,
}: {
  categories: React.ReactNode
  children: React.ReactNode
  hero?: React.ReactNode
  highlights?: React.ReactNode
  sponsors: React.ReactNode
  sponsorOverflow?: React.ReactNode
}) {
  return (
    <div className="edition-shell" data-homepage-discovery>
      <DiscoverySidebar activePath={HOME_PATH}>
        <Suspense fallback={<CategoryNavSkeleton count={18} />}>
          {categories}
        </Suspense>
      </DiscoverySidebar>
      <div className="edition-opening">
        <div className="edition-first-screen">
          {hero}
          {sponsors}
        </div>
        {sponsorOverflow}
      </div>
      <div className="edition-feed">{children}</div>
      <aside className="edition-right" aria-label="More to discover">
        {highlights}
        <div className="edition-carbon" data-public-ad-slot>
          <CarbonAd pathname={HOME_PATH} variant="standard" />
        </div>
      </aside>
    </div>
  )
}
