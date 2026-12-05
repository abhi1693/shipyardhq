import Link from "next/link"
import { ResilientImage } from "@/components/atoms/resilient-image"
import { PRICING_PATH, sponsoredProductRedirectPath } from "@/lib/routes"
import { EditionLogo } from "./LaunchEdition"

interface Sponsor {
  slug: string
  name: string
  tagline: string | null
  logo: string | null
  bannerImage?: string | null
}

function SponsorCard({ product, lead }: { product: Sponsor; lead: boolean }) {
  return (
    <Link
      className="edition-sponsor-card"
      href={sponsoredProductRedirectPath(product.slug)}
      prefetch={false}
      target="_blank"
      rel="sponsored noopener noreferrer"
    >
      <div className="edition-card-body">
        <small>{lead ? "Weekly sponsor" : "Weekly partner"}</small>
        <div className="edition-card-name">
          <EditionLogo product={product} size={34} />
          <strong>{product.name}</strong>
        </div>
        {product.tagline && <p>{product.tagline}</p>}
      </div>
      {product.bannerImage && (
        <div className="edition-card-art">
          <ResilientImage
            src={product.bannerImage}
            alt=""
            fill
            sizes="(max-width: 640px) 34vw, 190px"
            className="object-cover"
            fallback={null}
          />
        </div>
      )}
    </Link>
  )
}

export function WeeklySponsorShelf({
  lead,
  partners,
}: {
  lead: Sponsor | null
  partners: Sponsor[]
}) {
  const sponsors = lead ? [lead, ...partners] : partners
  const plans = `${PRICING_PATH}#weekly-sponsor`
  return (
    <section className="edition-shelf" aria-labelledby="edition-sponsor-title">
      <div className="edition-section-heading">
        <h2 id="edition-sponsor-title">Featured sponsors</h2>
        {sponsors.length > 1 && <Link href={plans}>Sponsorships</Link>}
      </div>
      <div
        className="edition-sponsor-grid"
        data-tiles={Math.min(3, sponsors.length)}
      >
        {sponsors.slice(0, 3).map((p) => (
          <SponsorCard key={p.slug} product={p} lead={p.slug === lead?.slug} />
        ))}
        {sponsors.length < 2 && (
          <Link className="edition-placement-link" href={plans}>
            <strong>Sponsor a launch week</strong>
            <span>See weekly placements</span>
          </Link>
        )}
      </div>
      {sponsors.length > 3 && (
        <details className="edition-more-partners">
          <summary>
            {sponsors.length - 3} more{" "}
            {sponsors.length === 4 ? "partner" : "partners"}
          </summary>
          <div className="edition-sponsor-grid">
            {sponsors.slice(3).map((p) => (
              <SponsorCard key={p.slug} product={p} lead={false} />
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
