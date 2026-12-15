import { Disclosure } from "@/components/atoms/disclosure"
import { BrowseToolbar } from "@/components/templates/public/browse/BrowseToolbar"
import { EditionCategoryNav } from "@/components/templates/public/DiscoverySidebar"
import { getCategoryDirectoryEntries } from "@/lib/server/catalog"
import Link from "next/link"
import { io } from "next/cache"
import { CalendarDays, Check, ChevronDown } from "lucide-react"
import {
  getUnrankedWeeklyLaunches,
  type PeriodicLeaderboardPayload,
} from "@/actions/public/leaderboard/actions"
import { getPartnerSpotlightProduct } from "@/actions/public/products/featured"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { LEADERBOARD_PATH, HOME_PATH } from "@/lib/routes"
import { buildProductListItem } from "@/lib/seo/product-list"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { getPriorityPlacementPlanIds } from "@/lib/products/priority-plans"
import { mapProductCardRecordToBase } from "@/lib/products/selects"
import { getIsoWeekKey } from "@/lib/server/leaderboard/weeks"
import {
  isAvailableRankingPeriod,
  RankedProducts,
  rankingPath,
  RankingsLayout,
} from "../Rankings"
import { PromotedShips } from "../promoted-ships"

type Period = PeriodicLeaderboardPayload["period"]

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})
const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})
const monthName = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
})
const periodNames = { day: "Daily", week: "Weekly", month: "Monthly" }

function adjacent(period: Period, start: Date, delta: number) {
  const result = new Date(start)
  if (period === "month") result.setUTCMonth(start.getUTCMonth() + delta, 1)
  else
    result.setUTCDate(start.getUTCDate() + delta * (period === "week" ? 7 : 1))
  return result
}

function ArchiveDates({
  leaderboard,
  start,
  today,
  category,
}: {
  leaderboard: PeriodicLeaderboardPayload
  start: Date
  today: Date
  category?: string | null
}) {
  const { period, archive } = leaderboard
  const dayCount = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
  ).getUTCDate()
  const weeks = new Set(archive.weeks.map((w) => `${w.year}-${w.week}`))
  const dayOrWeekDates =
    period === "day"
      ? Array.from(
          { length: dayCount },
          (_, i) =>
            new Date(
              Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), i + 1),
            ),
        )
      : [-2, -1, 0, 1, 2]
          .map((d) => adjacent("week", start, d))
          .filter(
            (d) => !weeks.size || +d === +start || weeks.has(getIsoWeekKey(d)),
          )
  const selectedMonth = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1),
  )
  const monthDates = archive.months.length
    ? archive.months.map((m) => new Date(Date.UTC(m.year, m.month - 1, 1)))
    : Array.from(
        { length: 12 },
        (_, i) =>
          new Date(
            Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1),
          ),
      )
  if (!monthDates.some((m) => +m === +selectedMonth))
    monthDates.push(selectedMonth)
  const months = monthDates.filter((m) => m <= today).sort((a, b) => +b - +a)
  return (
    <section className="ranking-panel ranking-dates">
      <h2>Browse the archive</h2>
      {period !== "month" && (
        <>
          <h3>{monthYear.format(start)}</h3>
          <nav
            aria-label={
              period === "day" ? "Days in this month" : "Nearby weeks"
            }
            className={period === "day" ? "ranking-days" : "ranking-weeks"}
          >
            {period === "day" &&
              ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((label) => (
                <small key={label} aria-hidden>
                  {label}
                </small>
              ))}
            {period === "day" &&
              Array.from(
                { length: (dayOrWeekDates[0].getUTCDay() + 6) % 7 },
                (_, i) => <i key={i} aria-hidden />,
              )}
            {dayOrWeekDates.map((d) => {
              const label =
                period === "day"
                  ? d.getUTCDate()
                  : `${shortDate.format(d)} – ${shortDate.format(adjacent("day", d, 6))}`
              return d > today || !isAvailableRankingPeriod(period, d) ? (
                <span key={+d} aria-disabled="true">
                  {label}
                </span>
              ) : (
                <Link
                  key={+d}
                  aria-label={
                    period === "day" ? shortDate.format(d) : undefined
                  }
                  href={rankingPath(period, d, category)}
                  aria-current={+d === +start ? "date" : undefined}
                >
                  {label}
                </Link>
              )
            })}
          </nav>
        </>
      )}
      <Disclosure
        className="ranking-month-picker"
        open={period === "month"}
        showIndicator={false}
        summary={
          <>
            <CalendarDays size={16} aria-hidden />
            Months
            <ChevronDown
              className="ranking-month-chevron"
              size={16}
              aria-hidden
            />
          </>
        }
      >
        <nav className="ranking-months" aria-label="Archive months">
          {months.map((m) => {
            const last = new Date(
              Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 0),
            ).getUTCDate()
            const anchor = new Date(
              Date.UTC(
                m.getUTCFullYear(),
                m.getUTCMonth(),
                Math.min(start.getUTCDate(), last),
              ),
            )
            const target = anchor > today ? today : anchor
            if (!isAvailableRankingPeriod(period, target)) return null
            return (
              <Link
                key={+m}
                aria-current={+m === +selectedMonth ? "date" : undefined}
                href={rankingPath(period, target, category)}
              >
                <span>
                  <strong>{monthName.format(m)}</strong>{" "}
                  <small>{m.getUTCFullYear()}</small>
                </span>
                {+m === +selectedMonth && <Check size={14} aria-hidden />}
              </Link>
            )
          })}
        </nav>
      </Disclosure>
    </section>
  )
}

export async function PeriodicLeaderboardView({
  leaderboard,
  categorySlug,
}: {
  leaderboard: PeriodicLeaderboardPayload
  categorySlug?: string | null
}) {
  await io()
  const { period, periodLabel } = leaderboard
  const start = new Date(leaderboard.periodStart)
  const now = new Date()
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
  const [priorityPlanIds, partner, filterCategories, unranked] =
    await Promise.all([
      getPriorityPlacementPlanIds(),
      period === "month"
        ? getPartnerSpotlightProduct(now.toISOString().slice(0, 13))
        : null,
      getCategoryDirectoryEntries(),
      getUnrankedWeeklyLaunches(leaderboard, categorySlug),
    ])
  const items = leaderboard.products.slice(0, 100).map((product, index) => {
    const rank =
      "leaderboardRank" in product &&
      typeof product.leaderboardRank === "number"
        ? product.leaderboardRank
        : index + 1
    return {
      ...mapProductCardRecordToBase(product, now, {
        priorityPlanIds,
        placementNow: now,
      }),
      rank,
    }
  })
  const path = rankingPath(period, start, categorySlug)
  const title =
    period === "week" ? "Weekly leaderboard" : `${periodNames[period]} recap`
  const description = `Ranked Shipyard products for ${periodLabel}.`
  const siteUrl = resolveSiteUrl()
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${siteUrl}${path}#itemlist`,
    name: `${title} · ${periodLabel}`,
    description,
    numberOfItems: items.length,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: items.map((product) =>
      buildProductListItem({ product, position: product.rank, siteUrl }),
    ),
  }
  const yesterday = adjacent("day", start, -1)
  return (
    <RankingsLayout
      period={period}
      date={start}
      category={categorySlug}
      title={title}
      filters={
        <BrowseToolbar
          groups={[]}
          categoryNavigation={
            <EditionCategoryNav
              categories={filterCategories}
              filterPath={rankingPath(period, start)}
              selectedCategory={categorySlug}
            />
          }
          filters={{ category: categorySlug ?? undefined }}
          total={items.length + unranked.length}
        />
      }
      sidebar={
        <>
          <ArchiveDates
            leaderboard={leaderboard}
            start={start}
            today={today}
            category={categorySlug}
          />
          {partner && <PromotedShips products={[partner]} />}
        </>
      }
    >
      <CoreStructuredData
        scriptKeyPrefix={`leaderboard-${period}-${start.toISOString().slice(0, 10)}`}
        webPage={{ path, name: itemList.name, description }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "Leaderboard", path: LEADERBOARD_PATH },
            { name: periodLabel, path },
          ],
          options: { pageUrl: path },
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemList).replace(/</g, "\\u003c"),
        }}
      />
      <div className="ranking-interval">
        <h2>{periodLabel}</h2>
        <p>
          {period === "week"
            ? leaderboard.periodEnd > now
              ? "Only this week’s launches compete. Scores update daily after midnight UTC."
              : "Final standings for launches that week."
            : period === "month"
              ? "Each product’s best launch week this month counts once."
              : "Activity on this day from products in their launch week."}
        </p>
      </div>
      <RankedProducts
        items={items}
        unranked={unranked.map((product) =>
          mapProductCardRecordToBase(product, now, {
            priorityPlanIds,
            placementNow: now,
          }),
        )}
        pendingDaily={
          period === "day" && +start === +today
            ? {
                previousDayHref: isAvailableRankingPeriod("day", yesterday)
                  ? rankingPath("day", yesterday, categorySlug)
                  : undefined,
              }
            : undefined
        }
      />
    </RankingsLayout>
  )
}
