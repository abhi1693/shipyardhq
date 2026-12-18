import Link from "next/link"
import { revalidatePath } from "next/cache"
import { notFound, redirect, RedirectType } from "next/navigation"
import { connection } from "next/server"
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  Copy,
  CreditCard,
  Globe2,
  ImagePlus,
  LayoutGrid,
  Link2,
  Monitor,
  Package,
  Tag,
  type LucideIcon,
} from "lucide-react"

import { generateVerificationTxtFromWebsite } from "@/lib/products/verification"
import { deleteProductAction, getProductById } from "@/actions/products/actions"
import { getListingStartingPrice } from "@/actions/public/plans/actions"
import { Button } from "@/components/atoms/button"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { Image } from "@/components/atoms/image"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import CopyButton from "@/components/molecules/CopyButton"
import { DomainVerificationPanel } from "@/components/molecules/DomainVerificationPanel"
import MemberProductHeaderActions from "@/components/molecules/MemberProductHeaderActions"
import {
  BillingPortalButton,
  SubscriptionRecoveryNotice,
} from "@/components/molecules/SubscriptionRecoveryNotice"
import { ProductMediaGallery } from "@/components/organisms/ProductMediaGallery"
import { ListingDescription } from "@/components/pages/products/_components/ListingPreview"
import { ProductLaunchPanel } from "@/components/templates/member/products/ProductLaunchPanel"
import { getLaunchSummary } from "@/lib/server/productLaunches"
import { MemberAnalyticsCharts } from "@/components/templates/member/products/analytics-charts"
import { formatPricingOfferPrice } from "@/lib/pricing/offer"
import { getProductTypeMeta } from "@/lib/product-types/models"
import { platformSchemaLabel } from "@/lib/products/page-cache"
import {
  DIRECTORIES_PATH,
  MEMBER_PRODUCTS_PATH,
  memberProductAnalyticsPath,
  memberProductSubmissionsPath,
  memberProductsStatusPath,
  memberProductEditPath,
  memberProductPath,
  memberProductUpgradePath,
  productPath,
} from "@/lib/routes"
import { resolveProductAnalyticsAccess } from "@/lib/server/analytics/productAnalytics"
import { getProductTrafficSummary } from "@/lib/server/analytics/productTrafficSummary"
import { getSubscriptionRecoveryNotice } from "@/lib/server/subscriptionRecoveryNotice"
import { siteConfig } from "@/lib/siteConfig"
import styles from "./details.module.css"

const listingDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

function ListingFact({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <dt className="flex shrink-0 items-center gap-2 text-[#526964]">
        <Icon aria-hidden size={15} />
        {label}
      </dt>
      <dd className="min-w-0 text-right font-medium wrap-anywhere">
        {children}
      </dd>
    </div>
  )
}

function humanize(value?: string | null) {
  if (!value) return "Not set"
  return value.replace(/_/g, " ")
}

export default async function ViewUserProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  await connection()

  const { slug } = await params
  const sp = (await searchParams) || {}
  const celebrateValue = sp["celebrate"]
  const celebrate = Array.isArray(celebrateValue)
    ? celebrateValue.includes("1")
    : celebrateValue === "1"

  const product = await getProductById(slug, "slug")
  if (!product) return notFound()
  const published = product.status === "published"
  const productId = product.id
  const productSlug = product.slug

  async function removeProduct() {
    "use server"
    const result = await deleteProductAction(productId)
    if ("error" in result) {
      if (result.error === "Product not found")
        redirect(memberProductsStatusPath("not-found"), RedirectType.replace)
      return { error: "We couldn’t delete this product. Please try again." }
    }
    revalidatePath(MEMBER_PRODUCTS_PATH)
    redirect(memberProductsStatusPath("deleted"), RedirectType.replace)
  }

  const publicPath = productPath(productSlug)
  const directoryType =
    product.type && product.type !== "other"
      ? getProductTypeMeta(product.type)?.slug
      : undefined
  const analyticsPath = memberProductAnalyticsPath(productSlug)
  const editPath = memberProductEditPath(productSlug)
  const { hasBasicAnalytics } = resolveProductAnalyticsAccess({
    plan: product.plan,
  })
  const canViewAnalytics = hasBasicAnalytics
  const isFreePlan = product.plan?.isDefault ?? true
  const [fromPrice, recoveryNotice, trafficSummary, launch] = await Promise.all(
    [
      published && isFreePlan
        ? getListingStartingPrice().catch(() => null)
        : null,
      getSubscriptionRecoveryNotice(productId),
      published
        ? getProductTrafficSummary({
            productId,
            publishedAt: product.publishedAt,
          }).catch((error) => {
            console.error("Failed to load product traffic summary", {
              productId,
              error,
            })
            return null
          })
        : null,
      product.status === "archived" ? null : getLaunchSummary(productId),
    ],
  )

  const status = !published && launch?.scheduled ? "scheduled" : product.status
  const upgradePath = memberProductUpgradePath(productSlug)
  const recurring = product.plan?.type === "recurring_price" && !isFreePlan
  const hasSubscription =
    product.hasSubscription ||
    recurring ||
    product.sponsorships.some((s) => s.type === "recurring_price")
  const change = trafficSummary?.change ?? 0
  const hasMedia = Boolean(product.bannerImage || product.ProductMedia.length)
  const website = URL.parse(product.websiteUrl)
  const websiteLabel = product.websiteUrl
    .replace(/^https?:\/\//i, "")
    .replace(/\/$/, "")
  const publicUrl = new URL(publicPath, siteConfig.url)
  const trafficHeading = (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
      <h2 className={styles.title}>Listing traffic</h2>
      <Link
        className="member-link inline-flex items-center gap-1.5"
        href={canViewAnalytics ? analyticsPath : upgradePath}
      >
        <ChartNoAxesCombined size={16} />
        {canViewAnalytics ? "View analytics" : "Unlock analytics"}
        <ArrowUpRight size={15} />
      </Link>
      {trafficSummary && change !== 0 && (
        <p className="basis-full text-xs text-[#526964]">
          Page views {change > 0 ? "up" : "down"} {Math.abs(change)}% compared
          with the previous {trafficSummary.points.length}{" "}
          {trafficSummary.points.length === 1 ? "day" : "days"}.
        </p>
      )}
    </div>
  )
  return (
    <div data-product-details className={styles.page}>
      <header className={styles.header}>
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white text-xl font-semibold text-primary sm:size-16">
            <ProductLogoImage
              src={product.logo}
              name={product.name}
              width={64}
              height={64}
              className="size-full object-contain"
              fallbackClassName="bg-transparent text-xl text-primary"
              loading="eager"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-[30px]">
                {product.name}
              </h1>
              <span className="member-status" data-status={status}>
                {humanize(status)}
              </span>
            </div>
            <p className="mt-1 text-sm leading-5 wrap-anywhere text-[#526964] sm:text-[15px]">
              {product.tagline || product.websiteUrl}
            </p>
          </div>
        </div>
        <MemberProductHeaderActions
          publishedSlug={published ? productSlug : undefined}
          celebrate={celebrate}
          publishPath={
            status === "draft" && !launch?.lastLaunch ? upgradePath : undefined
          }
          editPath={editPath}
          deletion={{
            name: product.name,
            logo: product.logo,
            website: websiteLabel,
            hasSubscription,
            hasPaidLaunch: launch?.paid || launch?.hasCredit,
            initiallyOpen: sp.delete === "1" && !celebrate,
            action: removeProduct,
          }}
          className={styles.actions}
        />
      </header>
      {(sp.relaunch === "pending" || sp.relaunch === "failed") && (
        <p className="member-panel px-5 py-3 text-sm" role="status">
          {sp.relaunch === "pending"
            ? "We’re checking your payment. Refresh this page before trying again."
            : "Your relaunch payment didn’t go through. No new date was booked."}
        </p>
      )}
      {recoveryNotice && (
        <SubscriptionRecoveryNotice message={recoveryNotice} />
      )}
      <div className={styles.layout}>
        <div className="grid min-w-0 content-start gap-5">
          <section className={`member-panel p-5 sm:p-6 ${styles.listing}`}>
            <div className={styles.snapshot}>
              <div className={styles.gallery}>
                {hasMedia ? (
                  <ProductMediaGallery
                    bannerImage={product.bannerImage}
                    media={product.ProductMedia}
                    productName={product.name}
                  />
                ) : (
                  <Link
                    href={`${editPath}/assets`}
                    className="flex aspect-video flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-[#f4f8f5] text-sm font-medium text-primary hover:bg-[#e9f3ec]"
                  >
                    <ImagePlus aria-hidden size={24} />
                    Add product images
                  </Link>
                )}
              </div>
              <div className="min-w-0">
                <h2 className={styles.title}>Listing details</h2>
                <dl className="mt-2 divide-y divide-[#eaf0ec] text-sm">
                  <ListingFact icon={Globe2} label="Website">
                    {website &&
                    ["https:", "http:"].includes(website.protocol) ? (
                      <a
                        className="text-primary hover:underline"
                        href={website.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {websiteLabel}
                        <ArrowUpRight
                          className="ml-1 inline"
                          size={14}
                          aria-hidden
                        />
                      </a>
                    ) : (
                      product.websiteUrl
                    )}
                  </ListingFact>
                  <ListingFact icon={LayoutGrid} label="Category">
                    {product.category.name}
                  </ListingFact>
                  <ListingFact icon={Package} label="Type">
                    {getProductTypeMeta(product.type)?.label ||
                      humanize(product.type)}
                  </ListingFact>
                  <ListingFact icon={Tag} label="Pricing">
                    <span className="block first-letter:uppercase">
                      {humanize(product.pricingModel)}
                    </span>
                  </ListingFact>
                  {product.platforms.length > 0 && (
                    <ListingFact
                      icon={Monitor}
                      label={
                        product.platforms.length === 1
                          ? "Platform"
                          : "Platforms"
                      }
                    >
                      {product.platforms.map(platformSchemaLabel).join(", ")}
                    </ListingFact>
                  )}
                  {published && product.publishedAt && (
                    <ListingFact icon={CalendarDays} label="Published">
                      {listingDate.format(product.publishedAt)}
                    </ListingFact>
                  )}
                </dl>
              </div>
              {(product.description || product.keywords.length > 0) && (
                <div className={styles.about}>
                  {product.description && (
                    <>
                      <h2 className={styles.title}>Description</h2>
                      <ListingDescription description={product.description} />
                    </>
                  )}
                  {product.keywords.length > 0 && (
                    <ul
                      aria-label="Keywords"
                      className="flex flex-wrap gap-1.5"
                    >
                      {product.keywords.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-md bg-[#edf4f0] px-2.5 py-1 text-xs font-medium wrap-anywhere text-[#31594c]"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </section>
          {published && (
            <div className={styles.traffic}>
              {trafficSummary ? (
                <MemberAnalyticsCharts
                  publishedAt={product.publishedAt}
                  traffic={{
                    ...trafficSummary,
                    clicks: product.analytics?.websiteClicks ?? 0,
                  }}
                  heading={trafficHeading}
                />
              ) : (
                <section className="member-panel">
                  {trafficHeading}
                  <p className="p-5 text-sm text-[#526964]">
                    Traffic data is temporarily unavailable.
                  </p>
                </section>
              )}
            </div>
          )}
        </div>
        <aside className={styles.sidebar}>
          {published && (
            <section className="member-panel p-5">
              <h2 className={styles.title}>Directory submissions</h2>
              <p className="mt-2 text-sm leading-5 text-[#526964]">
                Choose directories and review your saved campaigns.
              </p>
              <Button asChild className="member-primary mt-4 w-full">
                <Link href={memberProductSubmissionsPath(productSlug)}>
                  Manage submissions
                </Link>
              </Button>
            </section>
          )}
          {launch &&
            (launch.lastLaunch || launch.scheduled || launch.hasCredit) && (
              <ProductLaunchPanel
                productId={productId}
                slug={productSlug}
                launch={launch}
                published={published}
              />
            )}
          {published && (
            <section className="member-panel p-5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className={styles.title}>Share listing</h2>
                <CopyButton
                  text={publicUrl.href}
                  className="min-w-24 rounded-md border-[#d4e3da] bg-white text-[13px] text-primary shadow-none"
                >
                  <Copy size={14} aria-hidden />
                  Copy link
                </CopyButton>
              </div>
              <Link
                className="mt-3 flex items-start gap-2 text-sm wrap-anywhere text-primary hover:underline"
                href={publicPath}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Link2 className="mt-0.5 shrink-0" size={16} aria-hidden />
                <span>
                  {publicUrl.host}
                  {publicPath}
                </span>
              </Link>
              <Link
                className="mt-3 block text-sm text-primary hover:underline"
                href={
                  directoryType
                    ? DIRECTORIES_PATH + "?type=" + directoryType
                    : DIRECTORIES_PATH
                }
              >
                Find more places to submit
              </Link>
            </section>
          )}
          {(published || hasSubscription) && (
            <section className={`member-panel ${styles.offer}`}>
              <div className={styles.plan}>
                <span className={styles.planArtwork}>
                  <Image
                    src="/images/shipyard-sailboat.avif"
                    alt=""
                    fill
                    sizes="182px"
                    className="object-cover object-[50%_31%]"
                  />
                </span>
                <div className="relative z-10">
                  <h2 className="text-sm font-medium text-white/85">
                    Listing plan
                  </h2>
                  <p className="mt-1 text-[26px] leading-tight font-semibold tracking-tight wrap-anywhere">
                    {product.plan?.name ?? "No plan assigned"}
                  </p>
                  {!isFreePlan && (
                    <p className="mt-2 text-sm">
                      {recurring ? "Subscription" : "One-time placement"}
                      {product.planExpiresAt && (
                        <span className="block">
                          Active through{" "}
                          {listingDate.format(product.planExpiresAt)}
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </div>
              <div className="space-y-4 p-5 text-sm leading-6 text-[#526964] sm:px-6">
                {isFreePlan && (
                  <p>
                    Promote your product in the launch feed or a relevant
                    category
                    {fromPrice !== null && (
                      <>
                        {" "}
                        from{" "}
                        <strong className="text-[#182e33]">
                          {formatPricingOfferPrice(fromPrice)}
                        </strong>
                      </>
                    )}
                    .
                  </p>
                )}
                {product.sponsorships.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-[#182e33]">
                      Active sponsorships
                    </h3>
                    <ul className="divide-y">
                      {product.sponsorships.map((s) => (
                        <li key={s.id} className="py-2">
                          {s.name}
                          {s.expiresAt && (
                            <span className="block text-xs">
                              Active through {listingDate.format(s.expiresAt)}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {published && (
                  <Button
                    asChild
                    size="auto"
                    className="member-primary w-full py-2 text-center leading-5 whitespace-normal"
                  >
                    <Link href={upgradePath}>
                      {isFreePlan
                        ? "Compare plans & sponsorships"
                        : "Add sponsorships"}
                      <ArrowRight size={16} />
                    </Link>
                  </Button>
                )}
                {hasSubscription && (
                  <BillingPortalButton className="h-10 w-full rounded-md border-[#d4e3da] text-primary shadow-none">
                    <CreditCard aria-hidden />
                    Manage subscription
                  </BillingPortalButton>
                )}
              </div>
            </section>
          )}
          <section aria-label="Domain verification" className="member-panel">
            <DomainVerificationPanel
              collapsible
              website={product.websiteUrl}
              productId={product.id}
              record={
                product.verification?.verificationTxt ||
                generateVerificationTxtFromWebsite(product.websiteUrl)
              }
              verified={!!product.verification?.isVerified}
              verifiedDate={
                product.verification?.verifiedAt
                  ? listingDate.format(product.verification.verifiedAt)
                  : undefined
              }
            />
          </section>
          <CarbonAd
            pathname={memberProductPath(productSlug)}
            variant="banner"
            className="mx-auto"
          />
        </aside>
      </div>
    </div>
  )
}
