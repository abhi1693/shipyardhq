import { FilterLink } from "@/components/molecules/FilterNavigation"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  ChartNoAxesCombined,
} from "lucide-react"
import { Image } from "@/components/atoms/image"
import { Button } from "@/components/atoms/button"
import { ListingShare } from "@/components/molecules/ListingShare"
import { MemberAnalyticsCharts } from "@/components/templates/member/overview/analytics-charts"
import {
  AudienceBreakdown,
  CrawlerActivity,
  DailyReport,
} from "@/components/templates/member/products/TrafficReport"
import {
  productPath,
  memberProductEditPath,
  memberProductAnalyticsPath,
  memberProductPath,
  memberProductUpgradePath,
} from "@/lib/routes"
import { requireManageableProduct } from "@/lib/server/productAccess"
import {
  getProductAnalyticsRecord,
  resolveProductAnalyticsAccess,
} from "@/lib/server/analytics/productAnalytics"
import { getMemberProductReport } from "@/lib/server/analytics/memberProductReport"

const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export default async function ProductAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ days?: string | string[] }>
}) {
  const [{ slug }, { days }] = await Promise.all([params, searchParams])
  const { product: ownerProduct } = await requireManageableProduct(slug, {
    unauthorizedRedirect: null,
  })
  const product = await getProductAnalyticsRecord(ownerProduct.id)
  if (!product) notFound()
  const { hasBasicAnalytics, hasAdvancedAnalytics } =
    resolveProductAnalyticsAccess(product)
  const back = memberProductPath(slug)
  if (!hasBasicAnalytics || product.status !== "published") redirect(back)

  const report = await getMemberProductReport(
    product,
    hasAdvancedAnalytics,
    days,
  ).catch((error) => {
    console.error("Unable to load listing analytics", {
      productId: product.id,
      error,
    })
    return null
  })
  const period = report?.period
  const traffic = report?.traffic
  const active =
    traffic && (traffic.pageViews > 0 || traffic.uniqueVisitors > 0)
  const path = memberProductAnalyticsPath(slug)
  const upgrade = memberProductUpgradePath(slug)
  const clicks = product.analytics?.websiteClicks ?? 0
  return (
    <section>
      <header className="member-heading">
        <div>
          <h1>{product.name}</h1>
          <p>
            Listing analytics
            {period && (
              <>
                {" "}
                · {date.formatRange(
                  period.current.start,
                  period.current.end,
                )}{" "}
                UTC
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {period && !period.pending && period.options.length > 1 && (
            <nav
              aria-label="Report period"
              className="flex gap-1 rounded-md border bg-white p-1"
            >
              {period.options.map((days) => (
                <Button
                  asChild
                  key={days}
                  variant="ghost"
                  size="sm"
                  className="px-2 text-xs aria-[current=page]:bg-[#e3f1e9] aria-[current=page]:text-primary sm:px-3 sm:text-sm"
                >
                  <FilterLink
                    href={path + "?days=" + days}
                    prefetch={false}
                    scroll={false}
                    aria-current={
                      period.current.days === days ? "page" : undefined
                    }
                  >
                    {days} days
                  </FilterLink>
                </Button>
              ))}
            </nav>
          )}
          <Button asChild variant="outline">
            <Link href={back}>
              <ArrowLeft aria-hidden />
              Back to product
            </Link>
          </Button>
        </div>
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(340px,30%)]">
        <div className="min-w-0 space-y-5">
          {traffic ? (
            <MemberAnalyticsCharts
              traffic={{
                points: traffic.timeseries.map((point) => ({
                  date: point.date.slice(0, 10),
                  label: point.label,
                  uniqueVisitors: point.uniqueVisitors,
                  views: point.pageViews,
                })),
                views: traffic.pageViews,
                visitors: traffic.uniqueVisitors,
                clicks,
              }}
              heading={
                <div className="member-panel-heading border-b">
                  <h2>Listing traffic</h2>
                  {report.previous && (
                    <Comparison
                      views={traffic.pageViews}
                      visits={traffic.uniqueVisitors}
                      previous={report.previous}
                      days={report.period.current.days}
                    />
                  )}
                </div>
              }
            />
          ) : (
            <section className="member-panel flex items-start gap-4 p-5">
              <CalendarClock
                className="mt-0.5 shrink-0 text-primary"
                aria-hidden
              />
              <div className="space-y-2">
                <h2 className="font-semibold">
                  {period?.pending
                    ? "Your first traffic report is pending"
                    : "Traffic report unavailable"}
                </h2>
                <p className="text-sm leading-6 text-[#526964]">
                  {period?.pending && product.publishedAt ? (
                    <>
                      Your listing went live on{" "}
                      {date.format(new Date(product.publishedAt))}. Reports
                      cover visits through {date.format(period.current.end)}.
                    </>
                  ) : (
                    "We couldn’t load the latest figures. Try again in a few minutes."
                  )}
                </p>
                {clicks > 0 && (
                  <p className="text-sm font-medium">
                    {clicks.toLocaleString("en-US")} website{" "}
                    {clicks === 1 ? "click" : "clicks"} so far
                  </p>
                )}
              </div>
            </section>
          )}
          {!active && (
            <section className="member-panel grid items-center gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              {product.bannerImage && (
                <Image
                  fallback={null}
                  src={product.bannerImage}
                  alt=""
                  width={672}
                  height={378}
                  className="aspect-video w-full rounded-md border object-contain"
                  sizes="(min-width:1280px) 30vw, (min-width:640px) 44vw, 90vw"
                />
              )}
              <div className="min-w-0 space-y-3 wrap-anywhere only:col-span-full">
                <h2 className="text-lg font-semibold">{product.name}</h2>
                <p className="text-sm leading-6 text-[#526964]">
                  {product.tagline}
                </p>
                <div className="flex flex-wrap items-center gap-4">
                  <Button asChild variant="outline">
                    <Link href={productPath(slug)}>
                      View listing <ArrowRight aria-hidden />
                    </Link>
                  </Button>
                  <Link
                    className="member-link"
                    href={memberProductEditPath(slug)}
                  >
                    Edit listing
                  </Link>
                </div>
              </div>
            </section>
          )}
          {!hasAdvancedAnalytics && active && (
            <section className="member-panel flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <h2 className="flex items-center gap-2 font-semibold">
                  <ChartNoAxesCombined
                    className="size-4 text-primary"
                    aria-hidden
                  />
                  Audience insights
                </h2>
                <p className="mt-1 text-sm leading-6 text-[#526964]">
                  See top countries, devices, browsers and AI crawler activity.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href={upgrade}>
                  Compare plans <ArrowRight aria-hidden />
                </Link>
              </Button>
            </section>
          )}
        </div>
        {active ? (
          <DailyReport points={traffic.timeseries} slug={slug} />
        ) : (
          <ListingShare
            name={product.name}
            slug={slug}
            tagline={product.tagline}
          />
        )}
        {traffic && hasAdvancedAnalytics && (
          <div className="min-w-0 space-y-5 xl:col-span-2">
            {active && <AudienceBreakdown traffic={traffic} />}
            <CrawlerActivity attention={report.attention} />
          </div>
        )}
      </div>
    </section>
  )
}

function Comparison({
  views,
  visits,
  previous,
  days,
}: {
  views: number
  visits: number
  previous: { views: number; visits: number }
  days: number
}) {
  function delta(now: number, prior: number) {
    if (!prior) return now > 0 ? "up from 0" : "unchanged"
    const change = Math.round(((now - prior) * 1000) / prior) / 10
    if (!change) return "unchanged"
    return (change > 0 ? "+" : "") + change + "%"
  }
  return (
    <p className="text-xs leading-5 text-[#526964]">
      Views {delta(views, previous.views)} · Visits{" "}
      {delta(visits, previous.visits)} vs. previous {days}{" "}
      {days === 1 ? "day" : "days"}
    </p>
  )
}
