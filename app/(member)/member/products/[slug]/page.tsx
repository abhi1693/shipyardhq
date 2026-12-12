import { SubscriptionRecoveryNotice } from "@/components/molecules/SubscriptionRecoveryNotice"
import { getSubscriptionRecoveryNotice } from "@/lib/server/subscriptionRecoveryNotice"
import { connection } from "next/server"
import { auth } from "@clerk/nextjs/server"

import { notFound, redirect } from "next/navigation"
import { formatDate } from "@/lib/ui/formatters"
import { DomainVerificationPanel } from "@/components/molecules/DomainVerificationPanel"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { getProductById } from "@/actions/products/actions"
import { requireManageableProduct } from "@/lib/server/productAccess"
import Link from "next/link"
import {
  memberProductAnalyticsPath,
  memberProductDeletePath,
  memberProductEditPath,
  memberProductPath,
  memberProductUpgradePath,
  productPath,
} from "@/lib/routes"
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  Layers,
  ShieldCheck,
  Megaphone,
  ArrowRight,
} from "lucide-react"
import { getPublicPlans } from "@/actions/public/plans/actions"
import { isStandalonePlacementPlan } from "@/lib/constants"
import {
  formatPricingOfferPrice,
  getDiscountedPriceCents,
} from "@/lib/pricing/offer"
import { MemberAnalyticsCharts } from "@/components/templates/member/overview/analytics-charts"
import { resolveProductAnalyticsAccess } from "@/lib/server/analytics/productAnalytics"
import ProductBadgeCelebrationGate from "@/components/molecules/ProductBadgeCelebrationGate"
import MemberProductHeaderActions from "@/components/molecules/MemberProductHeaderActions"
import { getProductTrafficSummary } from "@/lib/server/analytics/productTrafficSummary"
import { Image } from "@/components/atoms/image"
import { ANALYTICS_REPORTING_WINDOW_DAYS } from "@/lib/analytics/reportingWindow"

const title = "flex items-center gap-2 [&>svg]:size-4 [&>svg]:text-primary"
function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean)
  return (parts[0]?.[0] ?? "P") + (parts[1]?.[0] ?? "")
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
  await auth.protect()

  const { slug } = await params
  const sp = (await searchParams) || {}
  const celebrateValue = sp["celebrate"]
  const celebrate = Array.isArray(celebrateValue)
    ? celebrateValue.includes("1")
    : celebrateValue === "1"

  const { product: manageableProduct, currentUser } =
    await requireManageableProduct(slug, {
      unauthorizedRedirect: null,
      missingRedirect: null,
    })

  const product = await getProductById(manageableProduct.id)
  if (!product) return notFound()
  if (!product.plan) {
    redirect(memberProductUpgradePath(product.slug))
  }
  const productId = product.id
  const productSlug = product.slug
  const isOwner = manageableProduct.userId === currentUser.id
  const publicPath = productPath(productSlug)
  const analyticsPath = memberProductAnalyticsPath(productSlug)
  const editPath = memberProductEditPath(productSlug)
  const { hasBasicAnalytics } = resolveProductAnalyticsAccess({
    plan: product.plan,
  })
  const canViewAnalytics = hasBasicAnalytics
  const isFreePlan = product.plan.isDefault
  const [allPlans, recoveryNotice, trafficSummary] = await Promise.all([
    getPublicPlans().catch(() => []),
    getSubscriptionRecoveryNotice(productId),
    getProductTrafficSummary(productId, {
      rangeDays: ANALYTICS_REPORTING_WINDOW_DAYS,
      includeAdvanced: false,
      previousComparison: true,
    }).catch((error) => {
      console.error("Failed to load product traffic summary", {
        productId,
        error,
      })
      return null
    }),
  ])

  const upgradePath = memberProductUpgradePath(productSlug)
  const published = product.status === "published"
  const recurring = product.plan.type === "recurring_price" && !isFreePlan
  const offers = allPlans.filter(
    (plan) =>
      !plan.isDefault &&
      !isStandalonePlacementPlan(plan.slug) &&
      plan.price > 0,
  )
  const fromPrice = offers.length
    ? Math.min(...offers.map(getDiscountedPriceCents))
    : null
  const change = trafficSummary?.previousViews
    ? Math.round(trafficSummary.totalViewsChange * 10) / 10
    : 0
  const cover = product.bannerImage || product.ProductMedia[0]?.imageUrl
  const trafficHeading = (
    <div className="member-panel-heading border-b">
      <h2 className={title}>
        <ChartNoAxesCombined />
        Listing traffic
      </h2>
      <Link
        className="member-link flex items-center gap-1"
        href={canViewAnalytics ? analyticsPath : upgradePath}
      >
        {canViewAnalytics ? "Open analytics" : "Unlock analytics"}
        <ArrowUpRight size={15} />
      </Link>
      {trafficSummary && change !== 0 && (
        <p className="basis-full text-xs text-[#526964]">
          Page views {change > 0 ? "up" : "down"} {Math.abs(change)}% compared
          with the previous {trafficSummary.rangeDays} days.
        </p>
      )}
    </div>
  )
  return (
    <>
      <ProductBadgeCelebrationGate
        initialOpen={celebrate}
        productPublicPath={publicPath}
      />
      <header className="member-heading">
        <div className="flex min-w-0 flex-[1_1_24rem] items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg border bg-white text-lg font-semibold text-primary">
            {product.logo ? (
              <Image
                src={product.logo}
                alt=""
                width={54}
                height={54}
                className="size-full object-contain"
                eager
              />
            ) : (
              initials(product.name)
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1>{product.name}</h1>
              <span className="member-status" data-status={product.status}>
                {humanize(product.status)}
              </span>
            </div>
            <p className="[overflow-wrap:anywhere]">
              {product.tagline || product.websiteUrl}
            </p>
          </div>
        </div>
        <MemberProductHeaderActions
          publicPath={published ? publicPath : undefined}
          editPath={editPath}
          deletePath={
            isOwner ? memberProductDeletePath(productSlug) : undefined
          }
          subscription={
            recurring ||
            product.sponsorships.some((s) => s.type === "recurring_price")
          }
        />
      </header>
      {recoveryNotice && (
        <SubscriptionRecoveryNotice message={recoveryNotice} />
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,32%)]">
        <div className="min-w-0 space-y-5">
          {trafficSummary ? (
            <MemberAnalyticsCharts
              traffic={{
                views: trafficSummary.totalViews,
                visitors: trafficSummary.uniqueVisitors,
                clicks: product.analytics?.websiteClicks ?? 0,
                points: trafficSummary.viewsOverTime,
              }}
              rangeDays={trafficSummary.rangeDays}
              heading={trafficHeading}
            />
          ) : (
            <section className="member-panel">
              {trafficHeading}
              <p className="p-5 text-sm">
                Traffic data is temporarily unavailable.
              </p>
            </section>
          )}
          <section className="member-panel">
            <div className="member-panel-heading border-b">
              <h2 className={title}>
                <Layers />
                Listing details
              </h2>
              {published && (
                <Link
                  className="member-link flex min-w-0 items-center gap-1"
                  href={publicPath}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="truncate">shipyardhq.dev{publicPath}</span>
                  <ArrowUpRight size={15} className="shrink-0" />
                </Link>
              )}
            </div>
            <div className="flex flex-col items-start gap-5 p-4 sm:p-5 xl:flex-row">
              {cover && (
                <Image
                  src={cover}
                  width={480}
                  height={270}
                  alt={
                    product.bannerImage ? "Social banner" : "Product screenshot"
                  }
                  className="aspect-video w-full rounded-md border bg-[#f7faf8] object-contain xl:w-[38%]"
                />
              )}
              <dl className="flex w-full min-w-0 flex-1 flex-wrap gap-x-8 gap-y-4 text-sm [overflow-wrap:anywhere] [&_dt]:mb-1 [&_dt]:text-xs [&_dt]:text-[#526964]">
                <div>
                  <dt>Website</dt>
                  <dd>{product.websiteUrl}</dd>
                </div>

                <div>
                  <dt>Category</dt>
                  <dd>{product.category.name}</dd>
                </div>
                <div>
                  <dt>Pricing</dt>
                  <dd className="first-letter:uppercase">
                    {humanize(product.pricingModel)}
                  </dd>
                </div>
                {product.keywords.length > 0 && (
                  <div className="basis-full">
                    <dt>Keywords</dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {product.keywords.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-[#edf5f0] px-2 py-1 text-xs text-primary"
                        >
                          {tag}
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </section>
        </div>
        <aside className="min-w-0 space-y-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <section className="member-panel">
            <div className="member-panel-heading border-b">
              <h2 className={title}>
                <Megaphone />
                Listing plan
              </h2>
              <span className="rounded bg-[#e6f4ec] px-2 py-1 text-sm font-semibold text-primary">
                {product.plan.name}
              </span>
            </div>
            <div className="space-y-4 p-5 text-sm leading-6 text-[#526964]">
              {isFreePlan ? (
                <p>
                  Get a sponsored card in the launch feed or reach buyers
                  browsing a specific category or tag.
                  {fromPrice !== null && (
                    <>
                      {" "}
                      Paid plans start at{" "}
                      <strong className="text-[#182e33]">
                        {formatPricingOfferPrice(fromPrice)}
                      </strong>
                      .
                    </>
                  )}
                </p>
              ) : (
                <p>
                  {recurring ? "Subscription" : "One-time placement"}
                  {product.planExpiresAt && (
                    <> · Active through {formatDate(product.planExpiresAt)}</>
                  )}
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
                            Active through {formatDate(s.expiresAt)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Link className="member-primary w-full" href={upgradePath}>
                {isFreePlan
                  ? "Compare plans & sponsorships"
                  : "Add sponsorships"}
                <ArrowRight size={16} />
              </Link>
            </div>
          </section>
          <section className="member-panel">
            <div className="member-panel-heading border-b">
              <h2 className={title}>
                <ShieldCheck />
                Domain verification
              </h2>
            </div>
            <div className="p-5">
              {product.verification ? (
                <DomainVerificationPanel
                  website={product.websiteUrl}
                  productId={product.id}
                  record={product.verification.verificationTxt}
                  verified={product.verification.isVerified}
                  verifiedDate={
                    product.verification.verifiedAt
                      ? formatDate(product.verification.verifiedAt)
                      : undefined
                  }
                />
              ) : (
                <p className="text-sm text-[#526964]">
                  No verification record has been generated for this product.
                </p>
              )}
            </div>
          </section>
        </aside>
        <CarbonAd
          pathname={memberProductPath(productSlug)}
          variant="banner"
          className="mx-auto lg:col-start-1 lg:row-start-2"
        />
      </div>
    </>
  )
}
