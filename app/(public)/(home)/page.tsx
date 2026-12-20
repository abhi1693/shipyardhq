import { SkeletonLine } from "@/components/atoms/skeleton"
import {
  HighlightsSkeleton,
  LaunchEditionSkeleton,
} from "@/components/templates/public/homepage/LaunchSkeletons"
import { EditionCategoryNav } from "@/components/templates/public/DiscoverySidebar"
import Link from "next/link"
import { connection } from "next/server"
import { cache, Suspense } from "react"
import {
  EditionBrowseLink,
  LaunchHero,
  SiteVisits,
} from "@/components/templates/public/homepage/LaunchHero"
import { Placement } from "@/components/molecules/Placement"
import { getPeriodicLeaderboardByParams } from "@/actions/public/leaderboard/actions"
import { notFound, redirect } from "next/navigation"
import { HOMEPAGE_INITIAL_FEED_PAGE_SIZE } from "@/lib/homepage/feed-constants"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { HomepageDiscoveryLayout } from "@/components/templates/public/homepage/HomepageDiscoveryLayout"
import { LaunchEdition } from "@/components/templates/public/homepage/LaunchEdition"
import { HomepageSidebar } from "@/components/templates/public/homepage/HomepageSidebar"
import {
  getLatestLaunchDate,
  getPreviousEditionPreview,
  getLaunchEdition,
} from "@/lib/server/homepage/feed"
import { getCategoryDirectoryEntries } from "@/lib/server/catalog"
import { getSiteVisitSeries } from "@/lib/server/analytics/siteVisits"
import { buildPageMetadata } from "@/lib/metadata"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { editionPath, isEditionWeek, weekOf } from "@/lib/homepage/edition"
import {
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  ADVERTISE_PATH,
  weeklyLeaderboardPath,
} from "@/lib/routes"
import { getIsoWeekYearAndNumber } from "@/lib/server/leaderboard/weeks"
import { siteConfig } from "@/lib/siteConfig"

type PageProps = { searchParams: Promise<{ week?: string; page?: string }> }
const description =
  "Discover apps and tools from solo founders, indie hackers, entrepreneurs, and product teams. Browse this week’s launches or list your own product."

export async function generateMetadata({ searchParams }: PageProps) {
  const { week } = await searchParams
  const archived = isEditionWeek(week)
  const canonical = archived ? editionPath(week) : HOME_PATH
  const metadata = buildPageMetadata({
    title: archived
      ? `Product launches for the week of ${week}`
      : "New on Shipyard | Product launch directory",
    description,
    canonical,
  })
  // The Markdown homepage has no dated or paginated edition.
  if (archived) metadata.alternates = { canonical }
  return metadata
}

async function getHomepageOpening() {
  "use cache"
  applyCache(
    [
      TAGS.homepage,
      TAGS.products,
      TAGS.categories,
      TAGS.leaderboard,
      TAGS.analytics,
      TAGS.upvotes,
    ],
    DEFAULT_TTL.fast,
  )
  const now = new Date()
  const currentWeek = weekOf(now)
  const traffic = await getSiteVisitSeries().catch(() => [])
  return { currentWeek, traffic }
}

async function getEditionData(
  requestedWeek: string | undefined,
  currentWeek: string,
) {
  "use cache"
  applyCache(
    [
      TAGS.homepage,
      TAGS.products,
      TAGS.categories,
      TAGS.leaderboard,
      TAGS.upvotes,
    ],
    DEFAULT_TTL.fast,
  )
  const week = requestedWeek ?? currentWeek
  const [items, earlier] = await Promise.all([
    getLaunchEdition(week),
    week !== currentWeek ? getLatestLaunchDate(new Date(week)) : null,
  ])
  return {
    items,
    week,
    currentWeek,
    previousWeek: earlier ? weekOf(earlier) : undefined,
  }
}

const readOpening = cache(getHomepageOpening)

const readEdition = cache(async (searchParams: PageProps["searchParams"]) => {
  const [params, { currentWeek }] = await Promise.all([
    searchParams,
    readOpening(),
  ])
  const page = Number(params.page ?? 1)
  if (
    (params.week !== undefined && !isEditionWeek(params.week)) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000 ||
    (page > 1 && !params.week)
  )
    notFound()
  const edition = await getEditionData(params.week, currentWeek)
  if (params.week && !edition.items.length) notFound()
  if (page > 1) {
    const first = edition.items[(page - 1) * HOMEPAGE_INITIAL_FEED_PAGE_SIZE]
    if (!first) notFound()
    redirect(
      `${editionPath(edition.week)}#launch-${encodeURIComponent(first.slug)}`,
    )
  }
  return edition
})

async function EditionCount({ searchParams }: PageProps) {
  const { items, week, currentWeek } = await readEdition(searchParams)
  return (
    <EditionBrowseLink
      launchCount={items.length}
      current={currentWeek === week}
    />
  )
}

async function EditionCategories() {
  const categories = await getCategoryDirectoryEntries()
  return <EditionCategoryNav categories={categories} />
}

async function EditionFeed({ searchParams }: PageProps) {
  const { week, currentWeek, items, previousWeek } =
    await readEdition(searchParams)
  return (
    <>
      <LaunchEdition
        items={items}
        week={week}
        currentWeek={currentWeek}
        previousWeek={previousWeek}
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
          <Link href={ADVERTISE_PATH}>Advertise on Shipyard</Link>
        </div>
      </section>
    </>
  )
}

async function HomepageTraffic() {
  const { traffic } = await readOpening()
  return <SiteVisits days={traffic} />
}

async function HomepageHighlights({ searchParams }: PageProps) {
  const { week, currentWeek, items } = await readEdition(searchParams)
  const isoWeek = getIsoWeekYearAndNumber(new Date(week))
  const [previous, leaderboard] = await Promise.all([
    getPreviousEditionPreview(week),
    getPeriodicLeaderboardByParams({ period: "week", ...isoWeek, limit: 3 }),
  ])
  return (
    <HomepageSidebar
      pick={items.find((item) => item.isEditorPick)}
      leaders={leaderboard?.products ?? []}
      leaderboardHref={weeklyLeaderboardPath(isoWeek.year, isoWeek.week)}
      previous={previous}
      current={week === currentWeek}
    />
  )
}

// Archive metadata depends on the requested week.
async function EditionMetadataMarker() {
  await connection()
  return null
}

export default function HomePage({ searchParams }: PageProps) {
  return (
    <div data-homepage className="edition-home">
      <Suspense fallback={null}>
        <EditionMetadataMarker />
      </Suspense>
      <CoreStructuredData
        scriptKeyPrefix="home"
        webPage={{ path: HOME_PATH, name: siteConfig.tagline }}
        breadcrumbs={{ items: [{ name: "Home", path: HOME_PATH }] }}
      />
      <HomepageDiscoveryLayout
        categories={<EditionCategories />}
        hero={
          <LaunchHero
            visits={
              <Suspense
                fallback={<SkeletonLine className="w-44 self-center text-sm" />}
              >
                <HomepageTraffic />
              </Suspense>
            }
            browseLink={
              <Suspense fallback={<EditionBrowseLink />}>
                <EditionCount searchParams={searchParams} />
              </Suspense>
            }
          />
        }
        sponsors={<Placement sku="homepage" />}
        highlights={
          <Suspense fallback={<HighlightsSkeleton />}>
            <HomepageHighlights searchParams={searchParams} />
          </Suspense>
        }
      >
        <Suspense fallback={<LaunchEditionSkeleton />}>
          <EditionFeed searchParams={searchParams} />
        </Suspense>
      </HomepageDiscoveryLayout>
    </div>
  )
}
