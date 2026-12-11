import { DiscoverySidebar } from "../DiscoverySidebar"
import Link from "next/link"
import { ArrowRight, ListOrdered } from "lucide-react"
import type { ReactNode } from "react"
import { ProductCategoryPills } from "@/components/molecules/ProductCategoryPills"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ProductPlacementLink } from "@/components/molecules/ProductPlacementLink"
import type { ProductCardBase } from "@/components/molecules/ProductCard"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { CLOUDFLARE_ANALYTICS_MIN_START_DATE } from "@/lib/server/analytics/cloudflareAnalytics"
import { directoryPath } from "@/lib/directory-url"
import { getIsoWeekYearAndNumber } from "@/lib/server/leaderboard/weeks"
import {
  dailyLeaderboardPath,
  weeklyLeaderboardPath,
  currentMonthlyLeaderboardPath,
  LEADERBOARD_GUIDE_PATH,
  LEADERBOARD_PATH,
  BROWSE_PATH,
} from "@/lib/routes"

export type RankingPeriod = "day" | "week" | "month"

export function isAvailableRankingPeriod(period: RankingPeriod, date: Date) {
  const start = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  )
  if (period === "week")
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7))
  if (period === "month") start.setUTCDate(1)
  return (
    start.getTime() >=
    Date.parse(CLOUDFLARE_ANALYTICS_MIN_START_DATE + "T00:00:00Z")
  )
}

export function rankingPath(
  period: RankingPeriod,
  date: Date,
  category?: string | null,
) {
  const { year, week } = getIsoWeekYearAndNumber(date)
  const paths = {
    day: dailyLeaderboardPath(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
    ),
    week: weeklyLeaderboardPath(year, week),
    month: currentMonthlyLeaderboardPath(date),
  }
  return directoryPath(paths[period], { category: category || undefined })
}

const periods = {
  day: "Daily",
  week: "Weekly",
  month: "Monthly",
} as const

export function RankingsLayout({
  period,
  date,
  category,
  title,
  description,
  filters,
  sidebar,
  children,
}: {
  period: RankingPeriod
  date: Date
  category?: string | null
  title: string
  description: string
  filters: ReactNode
  sidebar: ReactNode
  children: ReactNode
}) {
  return (
    <div className="ranking-page">
      <div className="ranking-shell ranking-directory">
        <header className="ranking-header">
          <div className="ranking-heading">
            <span className="ranking-icon">
              <ListOrdered size={26} aria-hidden />
            </span>
            <h1>
              {title}
              <span>.</span>
            </h1>
          </div>
          <p>{description}</p>
          <nav className="ranking-tabs" aria-label="Leaderboard period">
            {Object.entries(periods).map(([key, label]) =>
              isAvailableRankingPeriod(key as RankingPeriod, date) ? (
                <Link
                  key={key}
                  aria-current={key === period ? "page" : undefined}
                  href={rankingPath(key as RankingPeriod, date, category)}
                >
                  {label}
                </Link>
              ) : (
                <span key={key} aria-disabled="true">
                  {label}
                </span>
              ),
            )}
          </nav>
        </header>
        <DiscoverySidebar
          activePath={LEADERBOARD_PATH}
          className="ranking-filters"
          label="Filter rankings"
        >
          {filters}
          <a className="ranking-archive-jump" href="#ranking-resources">
            Browse the archive
          </a>
        </DiscoverySidebar>
        <div className="ranking-body" id="browse-results" tabIndex={-1}>
          {children}
        </div>
        <aside
          className="ranking-sidebar"
          id="ranking-resources"
          aria-label="Leaderboard resources"
        >
          {sidebar}
          <Link className="ranking-guide-link" href={LEADERBOARD_GUIDE_PATH}>
            How rankings work <ArrowRight size={16} aria-hidden />
          </Link>
          <div data-public-ad-slot>
            <CarbonAd pathname={rankingPath(period, date)} />
          </div>
        </aside>
      </div>
    </div>
  )
}

export function RankedProducts({
  items,
  pendingDaily,
}: {
  items: (ProductCardBase & { rank: number })[]
  pendingDaily?: { previousDayHref?: string }
}) {
  if (!items.length)
    return (
      <section className="ranking-empty">
        {pendingDaily ? (
          <>
            <h2>Today’s rankings are pending</h2>
            <p>
              Daily standings are published after the UTC day ends and its
              traffic has been processed.
              {pendingDaily.previousDayHref && (
                <>
                  {" "}
                  <Link href={pendingDaily.previousDayHref}>
                    View yesterday’s rankings
                  </Link>
                  .
                </>
              )}
            </p>
          </>
        ) : (
          <>
            <h2>No ranked products for this period</h2>
            <p>
              Choose another period or{" "}
              <Link href={BROWSE_PATH}>browse the product directory</Link>.
            </p>
          </>
        )}
      </section>
    )
  return (
    <ol className="ranking-list" aria-label="Ranked products">
      {items.map((item) => {
        return (
          <li
            key={item.id}
            value={item.rank}
            className="ranking-row"
            data-top={item.rank <= 3 || undefined}
          >
            <span className="ranking-place" aria-label={`Rank ${item.rank}`}>
              {item.rank}
            </span>
            <span className="ranking-logo" aria-hidden>
              <ProductLogoImage
                name={item.name}
                src={item.logo}
                width={46}
                height={46}
                sizes="46px"
              />
            </span>
            <div className="ranking-product">
              <h3>
                <ProductPlacementLink product={item}>
                  {item.name}
                </ProductPlacementLink>
                {item.sponsored && <small>Sponsored</small>}
              </h3>
              {item.tagline && <p>{item.tagline}</p>}
              <div className="ranking-facts">
                <ProductCategoryPills
                  categories={item.categories}
                  pillClassName="bg-transparent border-none p-0 font-normal"
                />
                {item.badges?.slice(0, 2).map((badge) => (
                  <span key={badge}>{badge.replace(/[-_]+/g, " ")}</span>
                ))}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function RankingsSkeleton() {
  return (
    <div
      className="ranking-page"
      aria-busy="true"
      aria-label="Loading rankings"
    >
      <div className="ranking-shell ranking-directory">
        <div className="ranking-header">
          <h1>Leaderboard</h1>
        </div>
        <div className="ranking-body">
          <div className="ranking-placeholder" />
        </div>
      </div>
    </div>
  )
}
