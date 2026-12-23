import Link from "next/link"
import { Image } from "@/components/atoms/image"
import { ListingForm } from "@/components/templates/public/homepage/ListingForm"
import { BROWSE_PATH, DIRECTORIES_PATH } from "@/lib/routes"

export function ToolListingPanel() {
  return (
    <section className="tools-listing" aria-labelledby="tools-listing-title">
      <div className="tools-listing-copy">
        <h2 id="tools-listing-title">Launch on Shipyard HQ</h2>
        <p>
          List your product for free in the weekly launch feed. After launch
          week, founders can still find your page by category, platform or
          price.
        </p>
        <ListingForm />
        <div className="tools-listing-links">
          <Link href={BROWSE_PATH} prefetch={false} className="tools-text-link">
            Browse product listings
          </Link>
          <Link
            href={DIRECTORIES_PATH}
            prefetch={false}
            className="tools-text-link"
          >
            Find other launch directories
          </Link>
        </div>
      </div>
      <div className="tools-listing-art">
        <Image
          src="/images/shipyard-sailboat.avif"
          alt=""
          fill
          unoptimized
          loading="lazy"
        />
      </div>
    </section>
  )
}
