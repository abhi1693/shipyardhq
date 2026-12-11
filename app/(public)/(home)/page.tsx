import { EditionCategoryNav } from "@/components/templates/public/DiscoverySidebar"
import Link from "next/link"
import { connection } from "next/server"
import { cache, Suspense } from "react"
import {
  EditionBrowseLink,
  LaunchHero,
  SiteVisits,
} from "@/components/templates/public/homepage/LaunchHero"
import {
  weeklySponsorSlots,
  WeeklySponsorOverflow,
  WeeklySponsorShelf,
} from "@/components/templates/public/homepage/WeeklySponsorShelf"
import { getHomepageFeaturedPartners } from "@/lib/server/homepage/featured-partners"
import { getPeriodicLeaderboardByParams } from "@/actions/public/leaderboard/actions"
import { notFound, redirect } from "next/navigation"
import { HOMEPAGE_INITIAL_FEED_PAGE_SIZE } from "@/lib/homepage/feed-constants"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { HomepageDiscoveryLayout } from "@/components/templates/public/homepage/HomepageDiscoveryLayout"
import { LaunchEdition } from "@/components/templates/public/homepage/LaunchEdition"
import { HomepageSidebar } from "@/components/templates/public/homepage/HomepageSidebar"
import {
  getHomepageLaunchOfDay,
  getLatestLaunchDate,
  getPreviousEditionPreview,
  getLaunchEdition,
  getEditionPromotions,
} from "@/lib/server/homepage/feed"
import { getWeeklySponsors } from "@/lib/server/homepage/weekly-sponsors"
import { getCategoryDirectoryEntries } from "@/lib/server/catalog"
import { getPublicPlans } from "@/actions/public/plans/actions"
import {
  getWeeklySponsorOffer,
  getFeaturedPartnerOffers,
} from "@/lib/pricing/offer"
import { buildSignedImgproxyResponsiveImage } from "@/lib/images/imgproxy"
import { getSiteVisitSeries } from "@/lib/server/analytics/siteVisits"
import { buildPageMetadata } from "@/lib/metadata"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { editionPath, isEditionWeek, weekOf } from "@/lib/homepage/edition"
import {
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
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
      TAGS.plans,
      TAGS.categories,
      TAGS.leaderboard,
      TAGS.analytics,
      TAGS.upvotes,
    ],
    DEFAULT_TTL.fast,
  )
  const now = new Date()
  const currentWeek = weekOf(now)
  const [booked, plans, traffic] = await Promise.all([
    getWeeklySponsors(currentWeek),
    getPublicPlans(),
    getSiteVisitSeries().catch(() => []),
  ])
  const sponsors = booked.lead
    ? [booked.lead, ...booked.partners]
    : booked.partners
  const weeklySponsors = await Promise.all(
    sponsors.map(async (sponsor, index) => {
      if (!sponsor.bannerImage || index >= weeklySponsorSlots) return sponsor
      const artwork = await buildSignedImgproxyResponsiveImage({
        src: sponsor.bannerImage,
        widths: [192, 256, 320, 384, 480, 640, 768, 1024, 1280],
        defaultWidth: 384,
      })
      return { ...sponsor, artwork }
    }),
  )
  const { price, includedInPro } = getWeeklySponsorOffer(plans)
  const featured = getFeaturedPartnerOffers(plans)
  return {
    currentWeek,
    traffic,
    partnerRotationKey: now.toISOString().slice(0, 13),
    partnerOffers: featured.positions.map(({ after, slug, price, plan }) => ({
      after,
      slug,
      price,
      days: plan?.boostForDays,
    })),
    weeklySponsors,
    weeklyOffer: { price, includedInPro },
  }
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
      TAGS.plans,
      TAGS.categories,
      TAGS.leaderboard,
      TAGS.upvotes,
    ],
    DEFAULT_TTL.fast,
  )
  const week = requestedWeek ?? currentWeek
  const [items, showcase, partners, earlier] = await Promise.all([
    getLaunchEdition(week),
    getHomepageLaunchOfDay().catch(() => null),
    getEditionPromotions(week),
    week !== currentWeek ? getLatestLaunchDate(new Date(week)) : null,
  ])
  return {
    items,
    week,
    currentWeek,
    showcase,
    partners,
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
  const [
    { weeklySponsors, partnerOffers },
    featuredPartners,
    { week, currentWeek, items, previousWeek, showcase, partners },
  ] = await Promise.all([
    readOpening(),
    readOpening().then(({ partnerRotationKey }) =>
      getHomepageFeaturedPartners(partnerRotationKey),
    ),
    readEdition(searchParams),
  ])
  const bookedSlugs = new Set(weeklySponsors.map((sponsor) => sponsor.slug))
  const placements = (showcase ? [showcase, ...partners] : partners).filter(
    (product) => !bookedSlugs.has(product.slug),
  )
  return (
    <>
      <LaunchEdition
        items={items}
        week={week}
        currentWeek={currentWeek}
        previousWeek={previousWeek}
        promoted={placements}
        partnerSlots={partnerOffers.map((offer, index) => ({
          ...offer,
          products: featuredPartners[index],
        }))}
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
    </>
  )
}

async function HomepageTraffic() {
  const { traffic } = await readOpening()
  return <SiteVisits days={traffic} />
}

async function HomepageSponsors() {
  const { weeklySponsors, weeklyOffer } = await readOpening()
  return <WeeklySponsorShelf sponsors={weeklySponsors} offer={weeklyOffer} />
}

async function SponsorOverflow() {
  const { weeklySponsors } = await readOpening()
  return <WeeklySponsorOverflow sponsors={weeklySponsors} />
}

function SponsorPlaceholder() {
  return (
    <section
      className="edition-shelf"
      aria-label="Loading weekly sponsors"
      aria-busy="true"
    >
      <div className="edition-section-heading">
        <h2>Weekly sponsorships</h2>
      </div>
      <div className="edition-sponsor-grid" aria-hidden="true">
        {Array.from({ length: weeklySponsorSlots }, (_, index) => (
          <div
            key={index}
            className="edition-sponsor-card"
            style={{ gridRow: "span 2" }}
          />
        ))}
      </div>
    </section>
  )
}
async function HomepageHighlights({ searchParams }: PageProps) {
  const { week, currentWeek, items } = await readEdition(searchParams)
  const isoWeek = getIsoWeekYearAndNumber(new Date(currentWeek))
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
                fallback={
                  <span className="edition-site-visits" aria-hidden="true">
                    &nbsp;
                  </span>
                }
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
        sponsors={
          <Suspense fallback={<SponsorPlaceholder />}>
            <HomepageSponsors />
          </Suspense>
        }
        sponsorOverflow={
          <Suspense fallback={null}>
            <SponsorOverflow />
          </Suspense>
        }
        highlights={
          <Suspense fallback={<span aria-hidden="true" />}>
            <HomepageHighlights searchParams={searchParams} />
          </Suspense>
        }
      >
        <Suspense
          fallback={
            <p className="edition-loading" role="status">
              Loading launches…
            </p>
          }
        >
          <EditionFeed searchParams={searchParams} />
        </Suspense>
      </HomepageDiscoveryLayout>
    </div>
  )
}
