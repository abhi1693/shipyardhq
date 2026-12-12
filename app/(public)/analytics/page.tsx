import { Suspense } from "react"
import { connection } from "next/server"

import {
  AnalyticsPublicDashboard,
  type PublicAnalyticsRankedItem,
} from "@/components/molecules/AnalyticsPublicDashboard"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import prisma from "@/lib/prisma"
import { buildPageMetadata } from "@/lib/metadata"
import { ANALYTICS_PATH, HOME_PATH, productPath } from "@/lib/routes"
import { cacheGetOrSet } from "@/lib/server/cache"
import { getPublicSiteSnapshot } from "@/lib/server/analytics/providers/db"
import { createHash } from "node:crypto"
import { ReportFilters } from "./report-filters"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import {
  normalizedTrafficShares,
  trafficShare,
} from "@/lib/analytics/publicDisplay"
import { BRAND_NAME } from "@/lib/brand"
import {
  dailyVisitPoints,
  publicReportRange,
  type ReportQuery,
} from "@/lib/analytics/publicReportRange"
import { getPublicReportDates } from "@/lib/server/analytics/reportingWindow"

const PAGE_TITLE = "Analytics"
const ANALYTICS_PAGE_TOP_PRODUCT_LIMIT = 8
const ANALYTICS_PAGE_CACHE_TTL_SECONDS = 60 * 60 * 24

const dayLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

function rankedShares<T>(
  current: T[],
  item: (row: T) => {
    key: string
    label: string
    value: number
    code?: string | null
    href?: string
  },
): PublicAnalyticsRankedItem[] {
  const entries = current.map(item)
  const shares = normalizedTrafficShares(entries.map((entry) => entry.value))
  return entries.map(({ key, label, code, href }, index) => ({
    key,
    label,
    code,
    href,
    share: shares[index],
  }))
}

const periodFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: `See ${BRAND_NAME}'s traffic volume, visits, hourly activity, browser traffic, verified bots and crawlers, geography, and device traffic.`,
  canonical: ANALYTICS_PATH,
})

async function getCachedAnalyticsPageData(dates: string[]) {
  return cacheGetOrSet({
    key: [
      "analytics:page:traffic-snapshot:v10",
      createHash("sha256").update(dates.join(",")).digest("hex"),
    ],
    ttlSeconds: ANALYTICS_PAGE_CACHE_TTL_SECONDS,
    onError: (error) => {
      console.error("[analytics] failed to read/write page cache", { error })
    },
    loader: async () => {
      const snapshot = await getPublicSiteSnapshot(
        dates,
        ANALYTICS_PAGE_TOP_PRODUCT_LIMIT,
      )
      const productSlugs = snapshot.topProductPages
        .map((page) => page.slug?.toLowerCase())
        .filter((slug): slug is string => Boolean(slug))
      const products =
        productSlugs.length > 0
          ? await prisma.product.findMany({
              where: buildPublicDiscoveryProductWhere({
                slug: { in: productSlugs },
              }),
              select: { slug: true, name: true },
            })
          : []
      const productMap = new Map(
        products.map((product) => [product.slug.toLowerCase(), product]),
      )
      const topProducts = snapshot.topProductPages.flatMap((page) => {
        const slug = page.slug?.toLowerCase()
        const product = slug ? productMap.get(slug) : null
        if (!slug || !product) return []
        return [{ ...page, slug: product.slug, name: product.name }]
      })

      return { snapshot, topProducts }
    },
  })
}

export default function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<ReportQuery>
}) {
  return (
    <div className="traffic-report">
      <div className="traffic-wrap">
        <header className="traffic-heading">
          <h1>Shipyard traffic</h1>
          <p>
            Visit trends, leading product pages, and where Shipyard traffic
            comes from.
          </p>
        </header>
        <Suspense
          fallback={
            <div className="traffic-loading" role="status">
              Loading traffic report…
            </div>
          }
        >
          <AnalyticsPageContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  )
}

async function AnalyticsPageContent({
  searchParams,
}: {
  searchParams: Promise<ReportQuery>
}) {
  await connection()
  const [available, query] = await Promise.all([
    getPublicReportDates(),
    searchParams,
  ])
  const latest = available.at(-1)
  if (!latest)
    return (
      <p className="traffic-empty traffic-panel">
        No completed traffic reports are available yet.
      </p>
    )
  const { preset, window: reportingWindow } = publicReportRange(query, latest)
  const dates = available.filter(
    (day) => day >= reportingWindow.startDate && day <= reportingWindow.endDate,
  )
  const { snapshot, topProducts } = await getCachedAnalyticsPageData(dates)
  const currentTotal = snapshot.pageViews
  const products = rankedShares(topProducts, (product) => ({
    key: product.slug,
    label: product.name,
    href: productPath(product.slug),
    value: product.pageViews,
  }))
  const calendar = dailyVisitPoints(reportingWindow, snapshot.timeseries)
  const mix = snapshot.trafficComposition
  const [browserShare, verifiedShare, otherShare] = normalizedTrafficShares([
    mix.browserRequests,
    mix.verifiedAutomatedRequests,
    mix.otherRequests,
  ])
  return (
    <>
      <CoreStructuredData
        scriptKeyPrefix="analytics"
        webPage={{ path: ANALYTICS_PATH, name: PAGE_TITLE }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: PAGE_TITLE, path: ANALYTICS_PATH },
          ],
        }}
      />
      <div className="traffic-filters">
        <ReportFilters preset={preset} />
        <p className="traffic-coverage">
          Cloudflare · Updated through {periodFormat.format(new Date(latest))}{" "}
          (UTC)
        </p>
      </div>
      <AnalyticsPublicDashboard
        rangeLabel={periodFormat.formatRange(
          reportingWindow.start,
          reportingWindow.end,
        )}
        visits={snapshot.sessions}
        leadingPagesShare={trafficShare(
          topProducts.reduce((sum, row) => sum + row.pageViews, 0),
          currentTotal,
        )}
        points={calendar.map((point) => ({
          label: dayLabel.format(point.date),
          visits: point.visits,
        }))}
        crawlerShare={trafficShare(
          snapshot.aiCrawlerAttention.totalRequests,
          currentTotal,
        )}
        crawlerResponses={rankedShares(
          snapshot.aiCrawlerAttention.responseStatuses,
          (row) => ({ key: row.key, label: row.label, value: row.requests }),
        )}
        hourlyActivity={snapshot.hourlyActivity.map(
          ({ weekday, weekdayLabel, hour, visits }) => ({
            weekday,
            weekdayLabel,
            hour,
            visits,
          }),
        )}
        products={products}
        countries={rankedShares(snapshot.countries, (row) => ({
          key: `${row.code ?? ""}:${row.country}`,
          label: row.country,
          code: row.code,
          value: row.visitors,
        }))}
        trafficComposition={{
          browser: browserShare,
          verified: verifiedShare,
          other: otherShare,
          unclassifiedOnly:
            mix.totalRequests > 0 && mix.otherRequests === mix.totalRequests,
          verifiedCategories: rankedShares(
            snapshot.trafficComposition.verifiedCategories,
            (category) => ({
              key: category.category,
              label: category.category,
              value: category.requests,
            }),
          ),
        }}
        browsers={rankedShares(snapshot.browsers, (browser) => ({
          key: browser.browser,
          label: browser.browser,
          value: browser.visitors,
        }))}
        operatingSystems={rankedShares(snapshot.operatingSystems, (os) => ({
          key: os.os,
          label: os.os,
          value: os.visitors,
        }))}
        devices={rankedShares(snapshot.devices, (device) => ({
          key: device.deviceCategory,
          label: device.deviceCategory,
          value: device.visitors,
        }))}
      />
    </>
  )
}
