import Link from "next/link"
import { Star } from "lucide-react"
import { editionDate, editionPath } from "@/lib/homepage/edition"
import { productPath } from "@/lib/routes"
import type { getPreviousEditionPreview } from "@/lib/server/homepage/feed"
import { EditionLogo } from "./LaunchEdition"

type SidebarProduct = {
  slug: string
  name: string
  logo: string | null
  tagline: string | null
}

type ProductIdentity = Pick<SidebarProduct, "slug" | "name" | "logo">

type SidebarProps = {
  pick?: SidebarProduct
  leaders: (ProductIdentity & {
    category?: { name: string } | null
    leaderboardRank?: number
  })[]
  leaderboardHref: string
  previous: Awaited<ReturnType<typeof getPreviousEditionPreview>>
  current: boolean
}

function SidebarProductRow({
  product,
  detail,
  rank,
}: {
  product: ProductIdentity
  detail?: string | null
  rank?: number
}) {
  return (
    <span className="edition-sidebar-product">
      <span aria-hidden="true">
        <EditionLogo product={product} size={34} />
      </span>
      <span className="edition-sidebar-copy">
        <strong>{product.name}</strong>
        {(detail || rank !== undefined) && (
          <span className="edition-sidebar-details">
            {detail && <small>{detail}</small>}
            {rank !== undefined && (
              <span className="edition-sidebar-rank">#{rank}</span>
            )}
          </span>
        )}
      </span>
    </span>
  )
}

export function HomepageSidebar({
  pick,
  leaders,
  leaderboardHref,
  previous,
  current,
}: SidebarProps) {
  return (
    <div className="edition-sidebar-discovery">
      <section
        id="homepage-top-three"
        aria-labelledby="sidebar-leaders-title"
        className="edition-sidebar-leaders"
      >
        <h2 id="sidebar-leaders-title">
          <Link href={leaderboardHref} prefetch={false}>
            {current ? "Top 3 this week" : "Top 3 that week"}
          </Link>
        </h2>
        {leaders.length ? (
          <ol className="edition-sidebar-list">
            {leaders.map((product, index) => (
              <li key={product.slug}>
                <Link href={productPath(product.slug)} prefetch={false}>
                  <SidebarProductRow
                    product={product}
                    detail={product.category?.name}
                    rank={product.leaderboardRank ?? index + 1}
                  />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p>
            {current
              ? "Scores update after each day ends at midnight UTC."
              : "No launches scored that week."}
          </p>
        )}
      </section>
      {pick && (
        <section
          aria-labelledby="sidebar-pick-title"
          className="edition-sidebar-pick"
        >
          <Link
            href={productPath(pick.slug)}
            prefetch={false}
            className="edition-sidebar-card"
          >
            <h2 id="sidebar-pick-title">
              <Star size={14} aria-hidden />
              Editor’s pick
            </h2>
            <SidebarProductRow product={pick} detail={pick.tagline} />
          </Link>
        </section>
      )}
      {previous && (
        <section
          aria-labelledby="sidebar-archive-title"
          className="edition-sidebar-archive"
        >
          <h2 id="sidebar-archive-title">
            {current
              ? "Last week on Shipyard"
              : `Week of ${editionDate(previous.week, { month: "short", day: "numeric" })}`}
          </h2>
          <ul className="edition-sidebar-list">
            {previous.products.map((product) => (
              <li key={product.slug}>
                <Link href={productPath(product.slug)} prefetch={false}>
                  <SidebarProductRow
                    product={product}
                    detail={product.category}
                  />
                </Link>
              </li>
            ))}
          </ul>
          <Link
            className="edition-sidebar-archive-link"
            href={`${editionPath(previous.week)}#launch-board`}
            prefetch={false}
          >
            Browse all {previous.count.toLocaleString("en-US")}{" "}
            {previous.count === 1 ? "launch" : "launches"}
          </Link>
        </section>
      )}
    </div>
  )
}
