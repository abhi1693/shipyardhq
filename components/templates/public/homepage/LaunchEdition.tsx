import { FilterLink } from "@/components/molecules/FilterNavigation"
import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import type { CSSProperties } from "react"
import Link from "next/link"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import {
  FEATURED_PARTNER_INTERVAL,
  FEATURED_PARTNERS_PER_ROW,
  FEATURED_PARTNER_PLAN_SLUG,
} from "@/lib/constants"
import { editionDate, editionPath } from "@/lib/homepage/edition"
import { ProductPrice } from "@/components/atoms/product-price"
import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import { BROWSE_PATH, PRICING_PATH, categoryPath } from "@/lib/routes"
import { LaunchEditionAnchor } from "./LaunchEditionAnchor"

type EditionPricing = Pick<
  HomepageFeedItem,
  "pricingModel" | "startingPriceCents" | "currencyCode"
>

export function EditionLogo({
  product,
  size = 44,
}: {
  product: { name: string; logo?: string | null }
  size?: number
}) {
  return (
    <span className="edition-logo" style={{ width: size, height: size }}>
      <ProductLogoImage
        src={product.logo}
        name={product.name}
        width={size}
        height={size}
        sizes={`${size}px`}
        optimizationWidth={size * 2}
      />
    </span>
  )
}

type EditionItem = Pick<
  HomepageFeedItem,
  "id" | "slug" | "name" | "tagline" | "logo" | "categories" | "createdAt"
> &
  EditionPricing &
  Partial<
    Pick<
      HomepageFeedItem,
      "publishedAt" | "isSponsored" | "sponsoredWebsiteUrl"
    >
  > & {
    isEditorPick?: boolean
    launchedAt?: string
    relaunch?: boolean
  }

type EditionPromotion = Pick<
  EditionItem,
  "sponsoredWebsiteUrl" | "slug" | "name" | "logo"
> &
  EditionPricing & { tagline: string | null }

type EditionRow = {
  product: EditionPromotion
  launch?: EditionItem
  sponsored: boolean
  dayAnchor?: string
}

function getEditionRows(items: EditionItem[], promoted: EditionPromotion[]) {
  const placements = new Map(promoted.map((product) => [product.slug, product]))
  const sponsors: EditionRow[] = []
  const organic: EditionRow[] = []
  let previousDay: string | undefined

  for (const launch of items) {
    const hasPlacement = placements.delete(launch.slug)
    const sponsored = hasPlacement || launch.isSponsored === true
    const day = (
      launch.launchedAt ??
      launch.publishedAt ??
      launch.createdAt
    ).slice(0, 10)
    const rows = sponsored ? sponsors : organic
    rows.push({
      product: launch,
      launch,
      sponsored,
      dayAnchor: day !== previousDay ? `day-${day}` : undefined,
    })
    previousDay = day
  }

  for (const product of placements.values()) {
    sponsors.push({ product, sponsored: true })
  }
  return [...sponsors, ...organic]
}

type PartnerSlot = {
  after: number
  slug: string
  price: string | null
  days?: number
  products: {
    sponsoredWebsiteUrl?: string | null
    name: string
    slug: string
    logo: string | null
    tagline: string | null
  }[]
}

function FeaturedPartnerRow({ slot }: { slot: PartnerSlot }) {
  const { products, price, days, after, slug } = slot
  return (
    <li
      className="edition-featured-partner"
      data-featured-after={after}
      id={
        slug === FEATURED_PARTNER_PLAN_SLUG
          ? "homepage-featured-partner"
          : undefined
      }
    >
      {Array.from({ length: FEATURED_PARTNERS_PER_ROW }, (_, index) => {
        const product = products[index]
        if (!product && !price) return null
        return (
          <ProductPlacementLink
            key={index}
            className="edition-partner-link"
            product={product}
            sponsored
            fallbackHref={`${PRICING_PATH}#${slug}`}
          >
            {product ? (
              <EditionLogo product={product} />
            ) : (
              <span aria-hidden="true" className="edition-partner-mark">
                +
              </span>
            )}
            <span className="edition-partner-copy">
              <small>Featured partner</small>
              <strong>{product?.name ?? "Sponsor this spot"}</strong>
              {product?.tagline && (
                <span className="edition-tagline">{product.tagline}</span>
              )}
            </span>
            {!product && price && days && (
              <span className="edition-product-price">
                <b>{price}</b>
                <small>for {days} days</small>
              </span>
            )}
          </ProductPlacementLink>
        )
      })}
    </li>
  )
}

export function LaunchEdition({
  items,
  week,
  currentWeek,
  promoted = [],
  partnerSlots = [],
  previousWeek,
}: {
  items: EditionItem[]
  week: string
  currentWeek: string
  previousWeek?: string
  promoted?: EditionPromotion[]
  partnerSlots?: PartnerSlot[]
}) {
  const current = week === currentWeek
  const rows = getEditionRows(items, promoted)
  const entries = rows.map(({ product, launch, sponsored, dayAnchor }) => {
    const category = launch?.categories[0]
    return (
      <li
        key={product.slug}
        id={dayAnchor}
        className="edition-row"
        data-sponsored={sponsored || undefined}
      >
        <EditionLogo product={product} />
        <div className="edition-copy" id={`launch-${product.slug}`}>
          <ProductPlacementLink product={product} sponsored={!launch}>
            {product.name}
          </ProductPlacementLink>
          {product.tagline && (
            <p className="edition-tagline">{product.tagline}</p>
          )}
          <div className="edition-meta">
            {launch?.relaunch && <span>Relaunch</span>}
            {!launch ? (
              <span className="sponsor-label">Sponsored</span>
            ) : sponsored ? (
              <ProductPlacementLink
                className="sponsor-label"
                aria-label={`Visit ${product.name} (sponsored)`}
                product={product}
                sponsored
              >
                Sponsored
              </ProductPlacementLink>
            ) : launch.isEditorPick ? (
              <span className="edition-pick">Editor’s pick</span>
            ) : category?.slug ? (
              <Link
                className="edition-category"
                href={categoryPath(category.slug)}
                prefetch={false}
              >
                {category.name}
              </Link>
            ) : null}
          </div>
        </div>
        <ProductPrice className="edition-product-price" product={product} />
      </li>
    )
  })
  for (const slot of partnerSlots.toReversed()) {
    if (slot.after <= rows.length && (slot.products.length || slot.price)) {
      entries.splice(
        slot.after,
        0,
        <FeaturedPartnerRow key={`partner-slot-${slot.after}`} slot={slot} />,
      )
    }
  }
  return (
    <>
      <header className="edition-feed-heading" id="launch-board">
        <h2 id="weekly-tools-title">
          {current ? "New on Shipyard" : "Weekly launches"}
        </h2>
        <p>
          {current ? (
            <>
              {items.length.toLocaleString("en-US")}{" "}
              {items.length === 1 ? "tool" : "tools"} this week
            </>
          ) : (
            <>
              Week of{" "}
              {editionDate(week, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </>
          )}
        </p>
      </header>
      {rows.length > 0 && (
        <ul
          className="edition-rows"
          style={
            {
              "--edition-partner-interval": FEATURED_PARTNER_INTERVAL,
            } as CSSProperties
          }
          data-product-feed-section="weekly"
          aria-labelledby="weekly-tools-title"
          role="list"
        >
          {entries}
        </ul>
      )}
      {items.length === 0 && (
        <p className="edition-empty">No launches for this week yet.</p>
      )}
      <nav className="edition-pagination" aria-label="Weekly tools navigation">
        {previousWeek && (
          <FilterLink href={`${editionPath(previousWeek)}#launch-board`}>
            Earlier week
          </FilterLink>
        )}
        {!current && <FilterLink href="/#launch-board">This week</FilterLink>}
        <Link href={BROWSE_PATH}>Browse all products</Link>
      </nav>
      <LaunchEditionAnchor key={week} />
    </>
  )
}
