import Link from "next/link"
import { BadgeCheck } from "lucide-react"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import { ProductPrice } from "@/components/atoms/product-price"
import { categoryPath } from "@/lib/routes"
import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import { BrowseProductRow } from "../../browse/BrowseProductRows"

export function UserProductList({ items }: { items: HomepageFeedItem[] }) {
  return (
    <div className="browse-list">
      {items.map((product) => (
        <BrowseProductRow key={product.id} product={product} />
      ))}
    </div>
  )
}

export function EmptyUserProductFeed() {
  return <p className="makers-empty">No published launches yet.</p>
}

export function LatestMakerLaunch({ latest }: { latest: HomepageFeedItem }) {
  return (
    <article className="maker-latest">
      <div className="maker-work-label">
        <h3>Latest launch</h3>
        <time dateTime={latest.publishedAt ?? latest.createdAt}>
          {new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          }).format(new Date(latest.publishedAt ?? latest.createdAt))}
        </time>
      </div>
      <ProductPlacementLink product={latest} className="maker-latest-link">
        <span className="maker-launch-logo" aria-hidden>
          <ProductLogoImage
            src={latest.logo}
            name={latest.name}
            width={54}
            height={54}
          />
        </span>
        <span>
          <strong>
            {latest.name}
            {latest.isVerified && (
              <BadgeCheck size={16} role="img" aria-label="Verified" />
            )}
          </strong>
          {latest.isSponsored && <small>Sponsored</small>}
          {latest.tagline && <span>{latest.tagline}</span>}
        </span>
      </ProductPlacementLink>
      <div className="maker-latest-meta">
        {latest.categories.length > 0 && (
          <ul className="maker-tags">
            {latest.categories.map((category) => (
              <li key={category.slug ?? category.name}>
                {category.slug ? (
                  <Link href={categoryPath(category.slug)}>
                    {category.name}
                  </Link>
                ) : (
                  <span>{category.name}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        <ProductPrice product={latest} />
      </div>
    </article>
  )
}
