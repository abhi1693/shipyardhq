import type { ReactNode } from "react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { getCategoryDirectoryEntries } from "@/lib/server/catalog"
import { USERS_PATH } from "@/lib/routes"
import { DiscoverySidebar, EditionCategoryNav } from "../DiscoverySidebar"

export async function MakersLayout({
  pathname,
  heading,
  children,
  sidebar,
}: {
  heading?: ReactNode
  pathname: string
  children: ReactNode
  sidebar: ReactNode
}) {
  const categories = heading ? [] : await getCategoryDirectoryEntries()
  return (
    <div
      className="makers-shell"
      data-maker-directory={heading ? true : undefined}
    >
      <DiscoverySidebar activePath={USERS_PATH}>
        <EditionCategoryNav categories={categories} filterPath={USERS_PATH} />
      </DiscoverySidebar>
      {heading && <div className="makers-intro">{heading}</div>}
      <div className="makers-main">{children}</div>
      <aside className="makers-rail" aria-label="Maker resources">
        {sidebar}
        <div data-public-ad-slot>
          <CarbonAd pathname={pathname} />
        </div>
      </aside>
    </div>
  )
}

export function MakersSkeleton() {
  return (
    <div className="makers-shell" aria-busy="true" aria-label="Loading makers">
      <div className="makers-main" aria-hidden="true">
        <div className="makers-loading-title" />
        <div className="makers-grid">
          {[0, 1, 2, 3].map((key) => (
            <div key={key} className="makers-loading-card" />
          ))}
        </div>
      </div>
    </div>
  )
}
