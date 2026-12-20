import { Placement } from "@/components/molecules/Placement"
import type { ReactNode } from "react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { BROWSE_PATH } from "@/lib/routes"
export function BrowseSidebar({ children }: { children?: ReactNode }) {
  return (
    <aside className="browse-sidebar" aria-label="Browse sidebar">
      <Placement sku="promoted" />
      <div data-public-ad-slot className="browse-carbon">
        <CarbonAd pathname={BROWSE_PATH} />
      </div>
      {children}
    </aside>
  )
}
