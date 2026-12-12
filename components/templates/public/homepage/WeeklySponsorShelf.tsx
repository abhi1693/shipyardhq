import { Disclosure } from "@/components/atoms/disclosure"
import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import Link from "next/link"
import { Plus } from "lucide-react"
import { ResilientImage } from "@/components/atoms/resilient-image"
import { weeklySponsorSlots } from "@/lib/homepage/feed-constants"
import { getRootDomain } from "@/lib/domain"
import { PRICING_PATH } from "@/lib/routes"
import { EditionLogo } from "./LaunchEdition"

interface Sponsor {
  sponsoredWebsiteUrl?: string | null
  slug: string
  name: string
  tagline: string | null
  logo: string | null
  bannerImage?: string | null
  artwork?: { src: string; srcSet: string } | null
  websiteUrl?: string | null
}

const artworkSizes =
  "(max-width: 620px) 47vw, (max-width: 1120px) and (min-height: 825px) and (orientation: portrait) 47vw, (max-width: 1120px) 24vw, 23vw"

// The compact shelf hides artwork on short phones. Let the browser skip its download.
const compactArtwork = {
  media: "(max-width: 620px) and (max-height: 600px)",
  srcSet: "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=",
}

function SponsorCard({ product, slot }: { product: Sponsor; slot?: number }) {
  const sources = [
    ...(slot === undefined ? [] : [compactArtwork]),
    ...(product.artwork
      ? [{ srcSet: product.artwork.srcSet, sizes: artworkSizes }]
      : []),
  ]
  const domain = getRootDomain(product.websiteUrl)
  const fallback = <EditionLogo product={product} size={64} />
  return (
    <ProductPlacementLink
      className="edition-sponsor-card"
      product={product}
      sponsored
    >
      <div className="edition-card-art" aria-hidden="true">
        {product.bannerImage ? (
          <>
            <ResilientImage
              className="edition-art-backdrop"
              src={product.artwork?.src ?? product.bannerImage}
              sources={sources}
              placeholder="empty"
              alt=""
              fill
              sizes={artworkSizes}
              fallback={null}
            />
            <ResilientImage
              className="edition-art-banner"
              loading={slot === undefined ? "lazy" : "eager"}
              fetchPriority={slot === 0 ? "high" : "auto"}
              src={product.artwork?.src ?? product.bannerImage}
              sources={sources}
              placeholder="empty"
              alt=""
              fill
              sizes={artworkSizes}
              fallback={fallback}
            />
          </>
        ) : (
          fallback
        )}
      </div>
      <div className="edition-card-body">
        <span className="edition-card-logo" aria-hidden="true">
          <EditionLogo product={product} size={38} />
        </span>
        <strong>{product.name}</strong>
        {product.tagline && <p>{product.tagline}</p>}
        {domain && <small className="edition-card-footer">{domain}</small>}
      </div>
    </ProductPlacementLink>
  )
}

export function WeeklySponsorShelf({
  sponsors,
  offer,
}: {
  sponsors: (Sponsor | null)[]
  offer?: { price: string | null; includedInPro: boolean }
}) {
  const plans = `${PRICING_PATH}#weekly-sponsor`
  return (
    <section
      id="weekly-sponsors"
      className="edition-shelf"
      aria-labelledby="edition-sponsor-title"
    >
      <div className="edition-section-heading">
        <h2 id="edition-sponsor-title">
          {sponsors.length ? "This week’s sponsors" : "Weekly sponsorships"}
        </h2>
        {sponsors.filter(Boolean).length >= weeklySponsorSlots && (
          <Link href={plans}>Sponsor Shipyard</Link>
        )}
      </div>
      <div className="edition-sponsor-grid">
        {Array.from({ length: weeklySponsorSlots }, (_, index) => {
          const sponsor = sponsors[index]
          return sponsor ? (
            <SponsorCard
              key={sponsor.slug + ":" + index}
              product={sponsor}
              slot={index}
            />
          ) : (
            <Link
              key={`open-${index}`}
              className="edition-placement-link"
              href={plans}
            >
              <div
                className="edition-card-art edition-open-art"
                aria-hidden="true"
              />
              <div className="edition-card-body">
                <span className="edition-open-mark" aria-hidden="true">
                  <Plus size={20} />
                </span>
                <strong>Sponsor this spot</strong>
                {offer?.price && (
                  <span className="edition-open-price">
                    <b>{offer.price}</b> <span>per week</span>
                  </span>
                )}
                {offer?.includedInPro && (
                  <small className="edition-card-footer">
                    Included with Pro
                  </small>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export function WeeklySponsorOverflow({
  sponsors,
}: {
  sponsors: (Sponsor | null)[]
}) {
  const extraPartners = sponsors
    .slice(weeklySponsorSlots)
    .filter((p) => p !== null)
  if (!extraPartners.length) return null

  return (
    <Disclosure
      className="edition-more-partners"
      summary={
        <>
          {extraPartners.length} more{" "}
          {extraPartners.length === 1 ? "partner" : "partners"}
        </>
      }
    >
      <div className="edition-sponsor-grid">
        {extraPartners.map((p) => (
          <SponsorCard key={p.slug} product={p} />
        ))}
      </div>
    </Disclosure>
  )
}
