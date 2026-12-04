import { Fragment } from "react"
import Link from "next/link"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { HomepageUpvoteButton } from "./homepage-client"
import { editionDate, editionEnd, editionPath } from "@/lib/homepage/edition"
import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import { BROWSE_PATH, categoryPath, productCardPath } from "@/lib/routes"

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
  Partial<
    Pick<
      HomepageFeedItem,
      "publishedAt" | "isSponsored" | "scoreCount" | "isVoted" | "variant"
    >
  >

export function LaunchEdition({
  items,
  week,
  currentWeek,
  page,
  hasMore,
  showcase,
  promoted = [],
  calendar,
  previousWeek,
}: {
  items: EditionItem[]
  week: string
  currentWeek: string
  page: number
  hasMore: boolean
  previousWeek?: string
  calendar?: { day: string; page: number }[]
  promoted?: {
    slug: string
    name: string
    logo: string
    tagline: string | null
  }[]
  showcase?: React.ReactNode
}) {
  const days = new Map<string, EditionItem[]>()
  for (const item of items) {
    const day = (item.publishedAt ?? item.createdAt).slice(0, 10)
    if (!days.has(day)) days.set(day, [])
    days.get(day)!.push(item)
  }
  const entries = Array.from(days)
  const dayFormat = { month: "short", day: "numeric" } as const
  let rowNumber = 0
  return (
    <>
      <div className="edition-calendar" id="launch-board">
        <div>
          <h2>
            {week === currentWeek ? "This week’s launches" : "Weekly launches"}
          </h2>
          <p>
            {editionDate(week, dayFormat)} –{" "}
            {editionDate(new Date(editionEnd(week).getTime() - 1), {
              ...dayFormat,
              ...(week !== currentWeek && { year: "numeric" }),
            })}
          </p>
        </div>
        <nav aria-label="Jump to launch day">
          {(calendar ?? entries.map(([day]) => ({ day, page }))).map(
            ({ day, page: target }) => (
              <a
                key={day}
                href={`${days.has(day) ? "" : editionPath(week, target)}#day-${day}`}
              >
                {editionDate(day, { weekday: "short" })}
                <strong>{editionDate(day, { day: "numeric" })}</strong>
              </a>
            ),
          )}
        </nav>
      </div>
      {entries.map(([day, products]) => (
        <section
          key={day}
          className="edition-day"
          id={`day-${day}`}
          data-product-feed-section={day}
        >
          <h3>
            {editionDate(day, { weekday: "long" })}{" "}
            <time dateTime={day}>{editionDate(day, dayFormat)}</time>
          </h3>
          <div className="edition-rows">
            {products.map((product) => {
              const sponsored = product.isSponsored
              const category = product.categories[0]
              rowNumber++
              const position = rowNumber
              const slot =
                rowNumber >= 3 && (rowNumber - 3) % 8 === 0
                  ? promoted[(page - 1) * 3 + (rowNumber - 3) / 8]
                  : undefined
              return (
                <Fragment key={product.id}>
                  <article
                    className="edition-row"
                    data-sponsored={sponsored || undefined}
                  >
                    <EditionLogo product={product} />
                    <div className="edition-copy">
                      <Link
                        href={productCardPath(product.slug)}
                        prefetch={false}
                      >
                        {product.name}
                      </Link>
                      <p>{product.tagline}</p>
                    </div>
                    <div className="edition-meta">
                      {sponsored ? (
                        <Link
                          className="sponsor-label"
                          aria-label={`Visit ${product.name} (sponsored)`}
                          href={productCardPath(product.slug, {
                            sponsored: true,
                          })}
                          prefetch={false}
                          target="_blank"
                          rel="sponsored noopener"
                        >
                          Sponsored
                        </Link>
                      ) : product.variant === "promoted" ? (
                        <span>Editor’s pick</span>
                      ) : category?.slug ? (
                        <Link href={categoryPath(category.slug)}>
                          {category.name}
                        </Link>
                      ) : null}
                    </div>
                    <HomepageUpvoteButton
                      productId={product.id}
                      productSlug={product.slug}
                      initialCount={product.scoreCount}
                      initialUpvoted={product.isVoted}
                      className="edition-vote"
                    />
                  </article>
                  {slot && (
                    <article className="edition-row" data-sponsored="true">
                      <EditionLogo product={slot} />
                      <div className="edition-copy">
                        <Link
                          href={productCardPath(slot.slug, { sponsored: true })}
                          prefetch={false}
                          target="_blank"
                          rel="sponsored noopener"
                        >
                          {slot.name}
                        </Link>
                        <p>{slot.tagline}</p>
                      </div>
                      <span className="sponsor-label">Sponsored</span>
                    </article>
                  )}
                  {position === Math.min(8, items.length) && showcase}
                </Fragment>
              )
            })}
          </div>
        </section>
      ))}
      {!entries.length && (
        <p className="edition-empty">No launches for this week yet.</p>
      )}
      <nav className="edition-pagination" aria-label="Launch archive">
        {page > 1 && (
          <Link href={editionPath(week, page - 1)}>Previous launches</Link>
        )}
        {hasMore && (
          <Link href={editionPath(week, page + 1)}>More launches</Link>
        )}
        {previousWeek && (
          <Link href={editionPath(previousWeek)}>Earlier week</Link>
        )}
        {week !== currentWeek && <Link href="/">Latest week</Link>}
        <Link href={BROWSE_PATH}>Browse all products</Link>
      </nav>
    </>
  )
}
