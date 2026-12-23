import { Fragment } from "react"
import { Globe } from "lucide-react"
import { ListingPreviewName } from "./ListingForm"
import type { getRecentLaunches } from "@/lib/server/homepage/feed"
import { FilterLink } from "@/components/molecules/FilterNavigation"
import { Placement, type SamplePrice } from "@/components/molecules/Placement"
import Link from "next/link"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { editionDate, editionPath } from "@/lib/homepage/edition"
import { ProductPrice } from "@/components/atoms/product-price"
import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import { BROWSE_PATH, productPath, categoryPath } from "@/lib/routes"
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
  Partial<Pick<HomepageFeedItem, "publishedAt">> & {
    isEditorPick?: boolean
    launchedAt?: string
    relaunch?: boolean
  }

export function LaunchEdition({
  items,
  week,
  currentWeek,
  previousWeek,
  billboardPrice,
  recent = [],
}: {
  items: EditionItem[]
  week: string
  currentWeek: string
  previousWeek?: string
  billboardPrice?: SamplePrice
  recent?: Awaited<ReturnType<typeof getRecentLaunches>>
}) {
  const current = week === currentWeek
  const example = current && !items.length && !recent.length
  const days = items.map((product) =>
    (product.launchedAt ?? product.publishedAt ?? product.createdAt).slice(
      0,
      10,
    ),
  )
  const entries = items.map((product, index) => {
    const dayAnchor =
      days[index] !== days[index - 1] ? "day-" + days[index] : undefined
    const category = product.categories[0]
    return (
      <li key={product.slug} id={dayAnchor} className="edition-row">
        <EditionLogo product={product} />
        <div className="edition-copy" id={`launch-${product.slug}`}>
          <Link href={productPath(product.slug)} prefetch={false}>
            {product.name}
          </Link>
          {product.tagline && (
            <p className="edition-tagline">{product.tagline}</p>
          )}
          <div className="edition-meta">
            {product.relaunch && <span>Relaunch</span>}
            {product.isEditorPick ? (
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
  // Keep the sponsor independent of the organic ordering and day anchors.
  if (current && entries.length)
    entries.splice(
      Math.min(entries.length, 4),
      0,
      <Placement
        key="billboard"
        sku="billboard"
        samplePrice={billboardPrice}
        asListItem
      />,
    )
  return (
    <>
      <header className="edition-feed-heading" id="launch-board">
        <h2 id="weekly-tools-title">
          {example
            ? "Your product on Shipyard"
            : recent.length
              ? "Recently launched"
              : current
                ? "New on Shipyard"
                : "Weekly launches"}
        </h2>
        <p>
          {example ? (
            "Example listing"
          ) : current && !items.length ? (
            <Link href={BROWSE_PATH}>Browse all products</Link>
          ) : current ? (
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
      {example && (
        <div className="edition-example">
          <div className="edition-row">
            <span className="edition-logo">
              <Globe size={24} aria-hidden />
            </span>
            <div className="edition-copy">
              <ListingPreviewName />
              <p className="edition-tagline">Your tagline will appear here.</p>
            </div>
          </div>
          <p>
            Launch in the weekly feed and stay discoverable in search and
            categories after launch week.
          </p>
        </div>
      )}
      {example && <Placement sku="billboard" samplePrice={billboardPrice} />}
      {recent.length > 0 && (
        <ul className="edition-rows" aria-labelledby="weekly-tools-title">
          {recent.map((product, index) => (
            <Fragment key={product.slug}>
              <li className="edition-row">
                <EditionLogo product={product} />
                <div className="edition-copy">
                  <Link prefetch={false} href={productPath(product.slug)}>
                    {product.name}
                  </Link>
                  <p className="edition-tagline">{product.tagline}</p>
                </div>
                <time dateTime={product.launchedAt.toISOString()}>
                  {editionDate(product.launchedAt, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </time>
              </li>
              {current && index === Math.min(4, recent.length) - 1 && (
                <Placement
                  sku="billboard"
                  samplePrice={billboardPrice}
                  asListItem
                />
              )}
            </Fragment>
          ))}
        </ul>
      )}
      {entries.length > 0 && (
        <ul
          className="edition-rows"
          data-product-feed-section="weekly"
          aria-labelledby="weekly-tools-title"
          role="list"
        >
          {entries}
        </ul>
      )}
      {!example && !recent.length && (
        <nav
          className="edition-pagination"
          aria-label="Weekly tools navigation"
        >
          {previousWeek && (
            <FilterLink href={`${editionPath(previousWeek)}#launch-board`}>
              Earlier week
            </FilterLink>
          )}
          {!current && <FilterLink href="/#launch-board">This week</FilterLink>}
          <Link href={BROWSE_PATH}>Browse all products</Link>
        </nav>
      )}
      <LaunchEditionAnchor key={week} />
    </>
  )
}
