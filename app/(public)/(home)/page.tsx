import Link from "next/link"
import { Suspense } from "react"
import { LaunchHero } from "@/components/templates/public/homepage/LaunchHero"
import { WeeklySponsorShelf } from "@/components/templates/public/homepage/WeeklySponsorShelf"
import { getCategoriesWithCounts } from "@/actions/public/categories/actions"
import { notFound } from "next/navigation"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { HomepageDiscoveryLayout } from "@/components/templates/public/homepage/HomepageDiscoveryLayout"
import {
  EditionLogo,
  LaunchEdition,
} from "@/components/templates/public/homepage/LaunchEdition"
import {
  getHomepageLaunchOfDay,
  getLatestLaunchDate,
  getLaunchEdition,
  getEditionPromotions,
} from "@/lib/server/homepage/feed"
import { getWeeklySponsors } from "@/lib/server/homepage/weekly-sponsors"
import { getSiteVisitSeries } from "@/lib/server/analytics/siteVisits"
import { getPeriodicLeaderboard } from "@/actions/public/leaderboard/actions"
import { buildPageMetadata } from "@/lib/metadata"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  editionEnd,
  editionPath,
  isEditionWeek,
  weekOf,
} from "@/lib/homepage/edition"
import {
  HOME_PATH,
  CATEGORIES_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  categoryPath,
  LEADERBOARD_PATH,
  PRICING_PATH,
  productPath,
  sponsoredProductRedirectPath,
} from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"

type PageProps = { searchParams: Promise<{ week?: string; page?: string }> }
const description =
  "Discover apps and tools by launch day. Browse this week’s new products, meet the makers, and find a placement for your next launch."

export async function generateMetadata({ searchParams }: PageProps) {
  const { week, page } = await searchParams
  const archived = isEditionWeek(week)
  const canonical = archived ? editionPath(week, Number(page) || 1) : HOME_PATH
  const metadata = buildPageMetadata({
    title: archived
      ? `Product launches for the week of ${week}${Number(page) > 1 ? ` · Page ${Number(page)}` : ""}`
      : "New on Shipyard | Product launch directory",
    description,
    canonical,
  })
  // The Markdown homepage has no dated or paginated edition.
  if (archived) metadata.alternates = { canonical }
  return metadata
}

async function getEditionData(requestedWeek: string | undefined, page: number) {
  "use cache"
  applyCache(
    [
      TAGS.homepage,
      TAGS.products,
      TAGS.plans,
      TAGS.categories,
      TAGS.leaderboard,
      TAGS.analytics,
      TAGS.upvotes,
    ],
    DEFAULT_TTL.fast,
  )
  const currentWeek = weekOf(new Date())
  const latest = requestedWeek ? null : await getLatestLaunchDate()
  const week = requestedWeek ?? (latest ? weekOf(latest) : currentWeek)
  const [
    edition,
    booked,
    showcase,
    trending,
    partners,
    earlier,
    categories,
    traffic,
  ] = await Promise.all([
    getLaunchEdition(week, page),
    getWeeklySponsors(currentWeek),
    getHomepageLaunchOfDay().catch(() => null),
    getPeriodicLeaderboard({
      period: "week",
      periodStart: new Date(currentWeek),
      periodEnd: editionEnd(currentWeek),
      limit: 3,
    })
      .then((result) => result.products)
      .catch(() => []),
    getEditionPromotions(week),
    getLatestLaunchDate(new Date(week)),
    getCategoriesWithCounts(),
    getSiteVisitSeries().catch(() => []),
  ])
  return {
    week,
    currentWeek,
    traffic,
    ...edition,
    booked,
    showcase,
    trending,
    partners,
    popularCategories: categories
      .toSorted((a, b) => b.count - a.count)
      .slice(0, 5),
    previousWeek: earlier ? weekOf(earlier) : undefined,
  }
}

type Sponsor = {
  slug: string
  name: string
  tagline?: string | null
  logo?: string | null
}

function SponsorLink({
  product,
  size = 34,
}: {
  product: Sponsor
  size?: number
}) {
  return (
    <Link
      href={sponsoredProductRedirectPath(product.slug)}
      prefetch={false}
      target="_blank"
      rel="sponsored noopener"
      className="edition-sponsor-link"
    >
      <EditionLogo product={product} size={size} />
      <span>
        <strong>{product.name}</strong>
        <small>{product.tagline}</small>
      </span>
    </Link>
  )
}

async function EditionContent({ searchParams }: PageProps) {
  const params = await searchParams
  const page = Number(params.page ?? 1)
  if (
    (params.week !== undefined && !isEditionWeek(params.week)) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000 ||
    (page > 1 && !params.week)
  )
    notFound()
  const {
    week,
    currentWeek,
    items,
    calendar,
    previousWeek,
    hasMore,
    booked,
    showcase,
    trending,
    partners,
    popularCategories,
    launchCount,
    traffic,
  } = await getEditionData(params.week, page)
  if ((page > 1 || params.week) && !items.length) notFound()
  const categories = [
    ...new Map(
      items.flatMap((product) => product.categories).map((c) => [c.slug, c]),
    ).values(),
  ].slice(0, 3)
  const { lead, partners: weeklyPartners } = booked
  const bookedSlugs = [lead, ...weeklyPartners].flatMap((p) =>
    p ? [p.slug] : [],
  )
  const occupied = new Set([
    ...bookedSlugs,
    ...items.map((p) => p.slug),
    showcase?.slug,
  ])
  const inlinePartners = partners.filter((p) => !occupied.has(p.slug))
  const showcaseSlot =
    showcase && !bookedSlugs.includes(showcase.slug) ? (
      <section className="edition-showcase">
        <h2>Sponsored showcase</h2>
        <SponsorLink product={showcase} size={44} />
      </section>
    ) : null
  return (
    <HomepageDiscoveryLayout
      categories={categories}
      hero={
        <LaunchHero
          launchCount={launchCount}
          current={currentWeek === week}
          products={items}
          traffic={traffic}
        />
      }
      sponsors={<WeeklySponsorShelf lead={lead} partners={weeklyPartners} />}
      highlights={
        <aside className="edition-right" aria-label="More to discover">
          {trending.length > 0 && (
            <section className="edition-trending">
              <h2>Trending this week</h2>
              {trending.map((p) => (
                <Link key={p.slug} href={productPath(p.slug)}>
                  <EditionLogo product={p} size={32} />
                  <span>
                    <strong>{p.name}</strong>
                    <small>{p.category?.name}</small>
                  </span>
                </Link>
              ))}
              <Link href={LEADERBOARD_PATH}>Leaderboard</Link>
            </section>
          )}
          {popularCategories.length > 0 && (
            <section className="edition-categories">
              <h2>Popular categories</h2>
              <ul>
                {popularCategories.map((c) => (
                  <li key={c.slug}>
                    <Link href={categoryPath(c.slug)}>
                      <strong>{c.name}</strong>
                      <span>{c.count.toLocaleString("en-US")} products</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={CATEGORIES_PATH}>All categories</Link>
            </section>
          )}
        </aside>
      }
    >
      <LaunchEdition
        items={items}
        week={week}
        currentWeek={currentWeek}
        page={page}
        hasMore={hasMore}
        showcase={showcaseSlot}
        calendar={calendar}
        previousWeek={previousWeek}
        promoted={inlinePartners}
      />
      <section className="edition-maker">
        <div>
          <h2>Launch on Shipyard</h2>
          <p>
            Give your product a public page and a place in the weekly directory.
          </p>
        </div>
        <div>
          <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
            List your product
          </Link>
          <Link href={PRICING_PATH}>Compare launch plans</Link>
        </div>
      </section>
    </HomepageDiscoveryLayout>
  )
}

export default function HomePage(props: PageProps) {
  return (
    <div data-homepage className="edition-home">
      <CoreStructuredData
        scriptKeyPrefix="home"
        webPage={{ path: HOME_PATH, name: siteConfig.tagline }}
        breadcrumbs={{ items: [{ name: "Home", path: HOME_PATH }] }}
      />
      <Suspense
        fallback={
          <div className="edition-shell">
            <LaunchHero />
            <p className="edition-feed edition-loading" role="status">
              Loading launches…
            </p>
          </div>
        }
      >
        <EditionContent {...props} />
      </Suspense>
    </div>
  )
}
