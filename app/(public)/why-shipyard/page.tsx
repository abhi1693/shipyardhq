import { cache, Suspense } from "react"
import Link from "next/link"
import { unstable_rethrow } from "next/navigation"
import { Compass, Layers, Newspaper } from "lucide-react"

import { getBrowseProducts } from "@/actions/public/browse/actions"
import { getPublicProductMetaBySlug } from "@/actions/public/products/actions"
import { getHomepageBuilderSummaryPublic } from "@/actions/public/users/actions"
import { Button } from "@/components/atoms/button"
import { Image } from "@/components/atoms/image"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ResilientImage } from "@/components/atoms/resilient-image"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { browsePathFromParams } from "@/lib/browse/seo"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { isOptimizedImageSrc } from "@/lib/images/sources"
import { buildPageMetadata } from "@/lib/metadata"
import { getPlatformMetaByValue } from "@/lib/platforms/config"
import { getPricingModelMeta } from "@/lib/pricing/models"
import {
  ANALYTICS_PATH,
  BROWSE_PATH,
  CATEGORIES_PATH,
  HOME_PATH,
  LEADERBOARD_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
  USERS_PATH,
  WHY_SHIPYARD_PATH,
  alternativePath,
  categoryPath,
  guidePath,
  productPath,
  toolPath,
  userPath,
} from "@/lib/routes"
import { getSiteVisitSeries } from "@/lib/server/analytics/siteVisits"

const PAGE_TITLE = "A Product Hunt Alternative for Free Product Launches"

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description:
    "Reach people comparing tools by category, platform, and price. Publish a free Shipyard listing, send visitors to your website, and track the clicks your launch earns.",
  canonical: WHY_SHIPYARD_PATH,
})

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

async function getTrafficWindow() {
  "use cache"
  applyCache([TAGS.analytics], DEFAULT_TTL.medium)
  const days = await getSiteVisitSeries()
  const first = days[0]
  const last = days.at(-1)
  if (!first || !last) return null
  return {
    visits: days.reduce((sum, day) => sum + day.sessions, 0),
    period: dateFormat.formatRange(first.date, last.date),
  }
}

function optionalEvidence(error: unknown) {
  unstable_rethrow(error)
  console.error(
    "Unable to load public directory evidence for Why Shipyard.",
    error,
  )
  return null
}

const getDirectoryCatalog = cache(() =>
  getBrowseProducts({ pageSize: 1 }).catch(optionalEvidence),
)
type DirectoryListingData = NonNullable<
  Awaited<ReturnType<typeof getDirectoryCatalog>>
>["products"][number]

async function DirectoryEvidence() {
  const [catalog, traffic] = await Promise.all([
    getDirectoryCatalog(),
    getTrafficWindow().catch(optionalEvidence),
  ])
  return (
    ((catalog?.total ?? 0) > 0 || traffic) && (
      <div className="why-evidence">
        {catalog && catalog.total > 0 && (
          <Link href={BROWSE_PATH}>
            <strong>{catalog.total.toLocaleString("en-US")}</strong>
            <span>
              {catalog.total === 1 ? "Listed product" : "Listed products"}
            </span>
          </Link>
        )}
        {traffic && (
          <Link href={ANALYTICS_PATH}>
            <strong>{traffic.visits.toLocaleString("en-US")}</strong>
            <span>Sitewide visits</span>
            <small>{traffic.period}</small>
          </Link>
        )}
      </div>
    )
  )
}

function ListingArtwork() {
  return (
    <Image
      src="/guides/product-launch-checklist.webp"
      width={1024}
      height={506}
      unoptimized
      eager
      alt=""
      className="why-art"
    />
  )
}

function ListingFallback() {
  return (
    <aside
      className="why-example"
      aria-label="Example from the public directory"
    >
      <ListingArtwork />
      <div className="why-listing">
        <h2>Your own product page</h2>
        <p>
          Give buyers a screenshot of your product in use, a clear pitch, and a
          direct link to try it.
        </p>
        <Link className="why-text-link" href={BROWSE_PATH}>
          Explore the directory
        </Link>
      </div>
    </aside>
  )
}

async function DirectoryListing() {
  const listing = (await getDirectoryCatalog())?.products[0]
  if (!listing) return <ListingFallback />
  const profile = await getPublicProductMetaBySlug(listing.slug).catch(
    optionalEvidence,
  )
  const screenshot = profile?.ProductMedia.find((media) =>
    isOptimizedImageSrc(media.imageUrl),
  )
  const preview = screenshot?.imageUrl ?? profile?.bannerImage
  const platform = getPlatformMetaByValue(listing.platforms?.[0])
  const category = listing.categories?.find((item) => item.slug)
  const pricing = getPricingModelMeta(listing.pricingModel)
  return (
    <aside
      className="why-example"
      aria-label="Example from the public directory"
    >
      {isOptimizedImageSrc(preview) ? (
        <ResilientImage
          src={preview}
          alt={screenshot?.altText || `${listing.name} product preview`}
          width={960}
          height={500}
          sizes="(min-width: 800px) 480px, 100vw"
          eager
          className="why-art why-product-art"
          fallback={<ListingArtwork />}
        />
      ) : (
        <ListingArtwork />
      )}
      <div className="why-listing">
        <div className="why-product">
          <div className="why-logo">
            <ProductLogoImage
              name={listing.name}
              src={isOptimizedImageSrc(listing.logo) ? listing.logo : undefined}
              width={48}
              height={48}
              sizes="48px"
            />
          </div>
          <div className="min-w-0">
            <span>From the directory</span>
            <h2>{listing.name}</h2>
          </div>
        </div>
        {listing.tagline && <p>{listing.tagline}</p>}
        <div className="why-listing-meta">
          {category?.slug && (
            <Link href={categoryPath(category.slug)}>{category.name}</Link>
          )}
          {platform && (
            <Link href={browsePathFromParams({ platform: platform.slug })}>
              {platform.label}
            </Link>
          )}
          {pricing && (
            <Link
              href={browsePathFromParams({
                pricingModel: pricing.slug,
              })}
            >
              {pricing.label}
            </Link>
          )}
        </div>
        <Link className="why-text-link" href={productPath(listing.slug)}>
          View product listing
        </Link>
      </div>
    </aside>
  )
}

async function DirectoryPaths() {
  const catalog = await getDirectoryCatalog()
  return <DiscoveryPaths listing={catalog?.products[0]} />
}

function DiscoveryPaths({ listing }: { listing?: DirectoryListingData }) {
  const platform = getPlatformMetaByValue(listing?.platforms?.[0])
  const category = listing?.categories?.find((item) => item.slug)
  const alternative = listing?.alternatives?.[0]
  const pricing = getPricingModelMeta(listing?.pricingModel)
  const filterHref = browsePathFromParams({
    platform: platform?.slug,
    pricingModel: pricing?.slug,
  })
  const paths = [
    {
      Icon: Newspaper,
      title: "“What launched this week?”",
      detail:
        "Your launch gets a card in the weekly feed. A reader can open it, see what you built, and go straight to your website.",
      href: HOME_PATH,
      link: "Open the launch feed",
    },
    {
      Icon: Compass,
      title: platform
        ? `“What runs on ${platform.label}?”`
        : "“What fits my setup?”",
      detail:
        pricing && platform && listing
          ? `A buyer can choose a platform and a budget. Open Browse with the same filters as ${listing.name} to see the shortlist they would get.`
          : "Buyers can narrow the directory by platform, price, and product type. The details you add at launch help them find a match.",
      href: filterHref,
      link: "Try the Browse filters",
    },
    alternative
      ? {
          Icon: Layers,
          title: `“What else can I use besides ${alternative.name}?”`,
          detail: `People looking to switch can find ${listing?.name} on the alternatives page for a tool they already know.`,
          href: alternativePath(alternative.slug),
          link: `Explore ${alternative.name} alternatives`,
        }
      : {
          Icon: Layers,
          title: "“What else solves this problem?”",
          detail:
            "Your category gives buyers a shortlist to explore. The listing stays there after your launch week ends.",
          href: category?.slug ? categoryPath(category.slug) : CATEGORIES_PATH,
          link: category?.slug
            ? `Explore ${category.name}`
            : "Explore categories",
        },
  ]
  return (
    <div className="why-paths">
      {paths.map(({ Icon, title, detail, href, link }) => (
        <article key={href}>
          <h3>
            <Icon size={20} aria-hidden />
            {title}
          </h3>
          <p>{detail}</p>
          <Link className="why-text-link" href={href}>
            {link}
          </Link>
        </article>
      ))}
    </div>
  )
}

async function MakerExample() {
  const summary =
    await getHomepageBuilderSummaryPublic().catch(optionalEvidence)
  const maker = summary?.topFounder
  if (!maker) return null
  return (
    <div className="why-maker-example">
      <h3>
        <Link href={userPath(maker.id)}>{maker.name}</Link>
      </h3>
      <p>
        {maker.productCount.toLocaleString("en-US")} published{" "}
        {maker.productCount === 1 ? "product" : "products"}
      </p>
      {maker.topProductName && maker.topProductSlug && (
        <p>
          On this profile ·{" "}
          <Link
            className="why-text-link"
            href={productPath(maker.topProductSlug)}
          >
            {maker.topProductName}
          </Link>
        </p>
      )}
    </div>
  )
}

export default function WhyShipyardPage() {
  return (
    <>
      <CoreStructuredData
        scriptKeyPrefix="why-shipyard"
        webPage={{ path: WHY_SHIPYARD_PATH, name: PAGE_TITLE }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "Why Shipyard", path: WHY_SHIPYARD_PATH },
          ],
        }}
      />
      <div className="why-shipyard">
        <div className="why-wrap">
          <section className="why-hero" aria-labelledby="why-title">
            <div className="why-intro">
              <h1 id="why-title">
                Help buyers find you before they know your name.
              </h1>
              <p>
                Launch your product for free on Shipyard. After launch week,
                people can still find it by the problem it solves, the platform
                it runs on, or the tool it replaces.
              </p>
              <div className="why-actions">
                <Button asChild className="why-submit">
                  <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                    List your product for free
                  </Link>
                </Button>
                <a className="why-text-link" href="#discovery">
                  See how discovery works
                </a>
              </div>
              <Suspense fallback={null}>
                <DirectoryEvidence />
              </Suspense>
            </div>
            <Suspense fallback={<ListingFallback />}>
              <DirectoryListing />
            </Suspense>
          </section>
          <section
            id="discovery"
            className="why-discovery"
            aria-labelledby="why-discovery-title"
          >
            <h2 id="why-discovery-title">
              One listing answers three kinds of searches
            </h2>
            <Suspense fallback={<DiscoveryPaths />}>
              <DirectoryPaths />
            </Suspense>
          </section>
          <section className="why-maker" aria-labelledby="why-maker-title">
            <div>
              <h2 id="why-maker-title">
                Give people one place to see what you’ve built
              </h2>
              <p>
                Your maker profile brings your published launches together, with
                the newest first. Share it in your bio so someone who knows one
                of your products can see the rest.
              </p>
              <Link href={USERS_PATH} className="why-text-link">
                Explore maker profiles
              </Link>
            </div>
            <Suspense fallback={null}>
              <MakerExample />
            </Suspense>
          </section>
          <section className="why-measure" aria-labelledby="why-measure-title">
            <div>
              <h2 id="why-measure-title">
                Did your launch send anyone to your site?
              </h2>
              <p>
                Your Shipyard dashboard shows product visits and outbound
                website clicks. Read them together to decide what to do next.
              </p>
              <Link href={ANALYTICS_PATH} className="why-text-link">
                Explore Shipyard’s public traffic report
              </Link>
            </div>
            <dl>
              <div>
                <dt>People visit the listing but few click through</dt>
                <dd>
                  Try a screenshot of the problem being solved. Give readers a
                  specific reason to take the next step.
                </dd>
              </div>
              <div>
                <dt>People are clicking through</dt>
                <dd>
                  Check sign-ups or installs in your own analytics. If those
                  visitors are a good fit, you have a reason to promote the
                  launch again.
                </dd>
              </div>
            </dl>
          </section>
          <section
            className="why-preflight"
            aria-labelledby="why-preflight-title"
          >
            <Image
              src="/guides/product-demo-video.webp"
              alt=""
              width={720}
              height={360}
              sizes="(max-width: 760px) 100vw, 400px"
              className="why-preflight-art"
            />
            <div>
              <h2 id="why-preflight-title">
                Get your announcement ready to share
              </h2>
              <dl>
                <div>
                  <dt>
                    <Link
                      className="why-text-link"
                      href={toolPath("open-graph-social-preview-generator")}
                    >
                      Preview your social card
                    </Link>
                  </dt>
                  <dd>
                    See how your title and image look together in a feed, then
                    copy the Open Graph tags to your website.
                  </dd>
                </div>
                <div>
                  <dt>
                    <Link
                      className="why-text-link"
                      href={guidePath("product-demo-video")}
                    >
                      Plan a short product demo
                    </Link>
                  </dt>
                  <dd>
                    Storyboard one decision a buyer needs to see, then record
                    the task and show the result.
                  </dd>
                </div>
              </dl>
            </div>
          </section>
          <div className="why-records">
            <section aria-labelledby="why-verification-title">
              <h2 id="why-verification-title">
                Show buyers you control the product domain
              </h2>
              <p>
                Add Shipyard’s TXT record to your domain’s DNS settings and run
                the check from your listing. Once it passes, buyers can see the
                verification badge beside your product.
              </p>
              <Link
                className="why-text-link"
                href={browsePathFromParams({ verified: "true" })}
              >
                See verified products
              </Link>
            </section>
            <section aria-labelledby="why-archive-title">
              <h2 id="why-archive-title">Share where your launch placed</h2>
              <p>
                If your product ranks, link to that day, week, or month in your
                next founder update. Readers can open the archived leaderboard
                and see which other products placed that period.
              </p>
              <Link className="why-text-link" href={LEADERBOARD_PATH}>
                Explore the leaderboard archive
              </Link>
            </section>
          </div>
          <section
            className="why-decision"
            aria-labelledby="why-decision-title"
          >
            <div>
              <h2 id="why-decision-title">
                Is Shipyard right for your launch?
              </h2>
            </div>
            <dl>
              <div>
                <dt>
                  Can I list a product I already launched on Product Hunt?
                </dt>
                <dd>
                  Yes. List the version someone can try today, even if your
                  first launch was months ago. Buyers comparing alternatives can
                  use that page whenever they’re ready to switch.
                </dd>
              </div>
              <div>
                <dt>What does a free listing actually include?</dt>
                <dd>
                  Your public product page, a tracked website link, a standard
                  launch-feed card, and directory placement. Adding a Shipyard
                  badge to your website is optional.
                </dd>
              </div>
              <div>
                <dt>When would I pay?</dt>
                <dd>
                  When you want more visibility for a particular launch. Choose
                  a paid placement for a set window or a subscription. Your free
                  listing stays published after a boost ends.{" "}
                  <Link className="why-text-link" href={PRICING_PATH}>
                    Compare placements and prices
                  </Link>
                </dd>
              </div>
            </dl>
          </section>
          <section className="why-close">
            <div>
              <h2>Put your product in the directory</h2>
              <p>
                Bring your website, a one-sentence pitch, and a screenshot that
                shows your product doing its best work.
              </p>
            </div>
            <div className="why-actions">
              <Button asChild className="why-submit">
                <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                  Submit your product
                </Link>
              </Button>
              <Link
                className="why-text-link"
                href={guidePath("product-launch-checklist")}
              >
                Read the launch checklist
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
