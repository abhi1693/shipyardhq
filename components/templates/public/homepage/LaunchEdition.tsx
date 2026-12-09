import { cache, type CSSProperties } from "react"
import Link from "next/link"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import {
  FEATURED_PARTNER_INTERVAL,
  FEATURED_PARTNERS_PER_ROW,
  FEATURED_PARTNER_PLAN_SLUG,
} from "@/lib/constants"
import { editionDate, editionPath } from "@/lib/homepage/edition"
import { getPricingModelMeta } from "@/lib/pricing/models"
import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import {
  BROWSE_PATH,
  PRICING_PATH,
  categoryPath,
  productCardPath,
  sponsoredProductRedirectPath,
} from "@/lib/routes"
import { LaunchEditionAnchor } from "./LaunchEditionAnchor"

type EditionPricing = Pick<
  HomepageFeedItem,
  "pricingModel" | "startingPriceCents" | "currencyCode"
>

const currencyFormatter = cache(
  (currency: string) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
      trailingZeroDisplay: "stripIfInteger",
    }),
)

export function EditionPrice({ product }: { product: EditionPricing }) {
  const { pricingModel, startingPriceCents, currencyCode } = product
  const model =
    pricingModel === "custom"
      ? "Custom pricing"
      : getPricingModelMeta(pricingModel)?.label
  if (!model) return null

  const currency = currencyCode?.trim().toUpperCase()
  const hasFreeEntry =
    pricingModel === "free" ||
    (pricingModel === "freemium" && startingPriceCents === 0)
  const hasAmount =
    typeof startingPriceCents === "number" &&
    Number.isSafeInteger(startingPriceCents) &&
    startingPriceCents >= 0
  const amount =
    !hasFreeEntry && hasAmount && currency && /^[A-Z]{3}$/.test(currency)
      ? currencyFormatter(currency).format(startingPriceCents / 100)
      : null

  return (
    <span className="edition-product-price">
      {amount ? (
        <>
          <span>
            <small>From</small> {amount}
          </span>{" "}
          <small>{model}</small>
        </>
      ) : (
        model
      )}
    </span>
  )
}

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
  Partial<Pick<HomepageFeedItem, "publishedAt" | "isSponsored">> & {
    isEditorPick?: boolean
  }

type EditionPromotion = Pick<EditionItem, "slug" | "name" | "logo"> &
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
    const day = (launch.publishedAt ?? launch.createdAt).slice(0, 10)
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
          <Link
            key={index}
            className="edition-partner-link"
            href={
              product
                ? sponsoredProductRedirectPath(product.slug)
                : `${PRICING_PATH}#${slug}`
            }
            target={product ? "_blank" : undefined}
            rel={product ? "sponsored noopener noreferrer" : undefined}
            prefetch={false}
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
          </Link>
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
    const placementHref = productCardPath(product.slug, {
      sponsored: true,
    })
    return (
      <li
        key={product.slug}
        id={dayAnchor}
        className="edition-row"
        data-sponsored={sponsored || undefined}
      >
        <EditionLogo product={product} />
        <div className="edition-copy" id={`launch-${product.slug}`}>
          <Link
            href={launch ? productCardPath(product.slug) : placementHref}
            prefetch={false}
            target={launch ? undefined : "_blank"}
            rel={launch ? undefined : "sponsored noopener"}
          >
            {product.name}
          </Link>
          {product.tagline && (
            <p className="edition-tagline">{product.tagline}</p>
          )}
          <div className="edition-meta">
            {!launch ? (
              <span className="sponsor-label">Sponsored</span>
            ) : sponsored ? (
              <Link
                className="sponsor-label"
                aria-label={`Visit ${product.name} (sponsored)`}
                href={placementHref}
                prefetch={false}
                target="_blank"
                rel="sponsored noopener"
              >
                Sponsored
              </Link>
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
        <EditionPrice product={product} />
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
          <Link href={`${editionPath(previousWeek)}#launch-board`}>
            Earlier week
          </Link>
        )}
        {!current && <Link href="/#launch-board">This week</Link>}
        <Link href={BROWSE_PATH}>Browse all products</Link>
      </nav>
      <LaunchEditionAnchor key={week} />
    </>
  )
}
