import { SkeletonLine } from "@/components/atoms/skeleton"
import {
  HighlightsSkeleton,
  LaunchEditionSkeleton,
} from "@/components/templates/public/homepage/LaunchSkeletons"
import { EditionCategoryNav } from "@/components/templates/public/DiscoverySidebar"
import Link from "next/link"
import { HomepageReading } from "@/components/templates/public/homepage/HomepageReading"
import { connection } from "next/server"
import { cache, Suspense } from "react"
import { ListingPreviewProvider } from "@/components/templates/public/homepage/ListingForm"
import { LaunchHero } from "@/components/templates/public/homepage/LaunchHero"
import { catalog, hasPlacementStock } from "@/lib/server/commerce/ledger"
import prisma from "@/lib/prisma"
import { Placement, SpotlightSkeleton } from "@/components/molecules/Placement"
import { getPeriodicLeaderboardByParams } from "@/actions/public/leaderboard/actions"
import { notFound, redirect } from "next/navigation"
import { HOMEPAGE_INITIAL_FEED_PAGE_SIZE } from "@/lib/homepage/feed-constants"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { HomepageDiscoveryLayout } from "@/components/templates/public/homepage/HomepageDiscoveryLayout"
import { DiscoveryCollections } from "@/components/templates/public/homepage/DiscoveryCollections"
import { LaunchEdition } from "@/components/templates/public/homepage/LaunchEdition"
import { HomepageSidebar } from "@/components/templates/public/homepage/HomepageSidebar"
import {
  getRecentLaunches,
  getLatestLaunchDate,
  getPreviousEditionPreview,
  getLaunchEdition,
} from "@/lib/server/homepage/feed"
import { getCategoryDirectoryEntries } from "@/lib/server/catalog"
import { buildPageMetadata } from "@/lib/metadata"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { editionPath, isEditionWeek, weekOf } from "@/lib/homepage/edition"
import {
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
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
      TAGS.upvotes,
    ],
    DEFAULT_TTL.fast,
  )
  const now = new Date()
  const currentWeek = weekOf(now)
  return { currentWeek }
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
    recent:
      week === currentWeek && !items.length
        ? await getRecentLaunches(week)
        : [],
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

async function EditionHero({ searchParams }: PageProps) {
  const { items, recent, week, currentWeek } = await readEdition(searchParams)
  return (
    <LaunchHero
      hasRecent={recent.length > 0}
      count={items.length}
      current={week === currentWeek}
    />
  )
}

async function EditionCategories({ searchParams }: PageProps) {
  const { items, recent } = await readEdition(searchParams)
  if (!items.length && !recent.length) return null
  const categories = await getCategoryDirectoryEntries()
  return <EditionCategoryNav categories={categories} />
}

const readPlacementPrices = cache(async () => {
  await connection()
  const offers = await catalog().catch(() => [])
  async function price(sku: "homepage" | "billboard") {
    const offer = offers.find((item) => item.sku === sku)
    if (!offer) return undefined
    const available =
      offer.capacity > 0 &&
      (!offer.enabled ||
        (await hasPlacementStock(prisma, offer, 1, new Date()).catch(
          () => false,
        )))
    return { offer, available }
  }
  const [homepage, billboard] = await Promise.all([
    price("homepage"),
    price("billboard"),
  ])
  return { homepage, billboard }
})

async function Spotlight() {
  const prices = await readPlacementPrices()
  return <Placement sku="homepage" samplePrice={prices.homepage} />
}

async function EditionFeed({ searchParams }: PageProps) {
  const [{ week, currentWeek, items, previousWeek, recent }, prices] =
    await Promise.all([readEdition(searchParams), readPlacementPrices()])
  return (
    <>
      <LaunchEdition
        billboardPrice={prices.billboard}
        items={items}
        week={week}
        currentWeek={currentWeek}
        recent={recent}
        previousWeek={previousWeek}
      />
      {week === currentWeek && (items.length > 0 || recent.length > 0) && (
        <Suspense fallback={null}>
          <DiscoveryCollections
            excluded={[...items, ...recent].map((product) => product.slug)}
          />
        </Suspense>
      )}
      {items.length > 4 && (
        <div className="edition-maker">
          <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
            List your product
          </Link>
        </div>
      )}
    </>
  )
}

async function HomepageHighlights({ searchParams }: PageProps) {
  const { week, currentWeek, items } = await readEdition(searchParams)
  if (!items.length) return null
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

async function EditionReading({ searchParams }: PageProps) {
  const { week, currentWeek, items, recent } = await readEdition(searchParams)
  if (week !== currentWeek) return null
  return (
    <HomepageReading hasProducts={Boolean(items.length || recent.length)} />
  )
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
      <ListingPreviewProvider>
        <HomepageDiscoveryLayout
          categories={<EditionCategories searchParams={searchParams} />}
          hero={
            <Suspense
              fallback={
                <header
                  className="edition-intro"
                  aria-label="Loading launch directory"
                  aria-busy="true"
                >
                  <div className="edition-hero-placeholder">
                    <SkeletonLine className="w-3/4 text-5xl" />
                    <SkeletonLine className="w-2/3 text-5xl" />
                    <SkeletonLine className="w-3/4 text-lg" />
                    <SkeletonLine className="w-1/2 text-3xl" />
                  </div>
                </header>
              }
            >
              <EditionHero searchParams={searchParams} />
            </Suspense>
          }
          sponsors={
            <Suspense fallback={<SpotlightSkeleton />}>
              <Spotlight />
            </Suspense>
          }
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
      </ListingPreviewProvider>
      <Suspense fallback={null}>
        <EditionReading searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
