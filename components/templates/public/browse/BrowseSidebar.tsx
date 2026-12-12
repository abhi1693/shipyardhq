import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import Link from "next/link"
import type { ReactNode } from "react"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { BROWSE_PATH, PRICING_PATH } from "@/lib/routes"

type WeeklyLead = {
  sponsoredWebsiteUrl?: string | null
  slug: string
  name: string
  tagline: string | null
  logo: string | null
}

export function BrowseSidebar({
  lead,
  price,
  children,
}: {
  lead: WeeklyLead | null
  price?: string | null
  children?: ReactNode
}) {
  return (
    <aside className="browse-sidebar" aria-label="Browse sidebar">
      <section className="browse-weekly">
        <h2>Weekly sponsor</h2>
        {lead ? (
          <ProductPlacementLink
            className="browse-sponsor-link"
            product={lead}
            sponsored
          >
            <span className="browse-sponsor-name">
              <span className="browse-sponsor-logo">
                <ProductLogoImage
                  src={lead.logo}
                  name={lead.name}
                  width={40}
                  height={40}
                />
              </span>
              <strong>{lead.name}</strong>
            </span>
            {lead.tagline && (
              <span className="browse-sponsor-tagline">{lead.tagline}</span>
            )}
          </ProductPlacementLink>
        ) : (
          <Link
            className="browse-sponsor-link"
            href={`${PRICING_PATH}#weekly-sponsor`}
          >
            <strong>Sponsor this spot</strong>
            <span className="browse-sponsor-tagline">
              {price ? (
                <>
                  <b>{price}</b> per week
                </>
              ) : (
                "View sponsorship plans"
              )}
            </span>
          </Link>
        )}
      </section>
      <div data-public-ad-slot className="browse-carbon">
        <CarbonAd pathname={BROWSE_PATH} />
      </div>
      {children}
    </aside>
  )
}
