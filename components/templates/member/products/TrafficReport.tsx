import { Download } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { Progress } from "@/components/atoms/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/atoms/table"
import { AiCrawlerTimeseriesChart } from "@/components/molecules/AiCrawlerTimeseriesChart"
import {
  FlagIcon,
  deviceIcon,
  formatPercent,
} from "@/components/molecules/AnalyticsShared"
import type { ProductAiCrawlerAttention } from "@/lib/server/analytics/productAiCrawlerAttention"
import type { ProductTrafficSummary } from "@/lib/server/analytics/providerTypes"
import type { ReactNode } from "react"

const number = new Intl.NumberFormat("en-US")

export function DailyReport({
  points,
  slug,
}: {
  points: ProductTrafficSummary["timeseries"]
  slug: string
}) {
  const csv = [
    "Date (UTC),Page views,Visits",
    ...points.map((point) =>
      [point.date.slice(0, 10), point.pageViews, point.uniqueVisitors].join(
        ",",
      ),
    ),
  ].join("\r\n")
  const peak = points.reduce((best, day) =>
    day.pageViews > best.pageViews ? day : best,
  )
  return (
    <section className="member-panel">
      <div className="member-panel-heading">
        <h2>Daily breakdown</h2>
        <Button asChild variant="outline" size="sm">
          <a
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
            download={slug + "-" + points[0].date.slice(0, 10) + ".csv"}
          >
            <Download aria-hidden />
            CSV
          </a>
        </Button>
      </div>
      <div
        className="max-h-[392px] overflow-auto focus-visible:outline-primary focus-visible:-outline-offset-2"
        role="region"
        aria-label="Daily traffic"
        tabIndex={0}
      >
        <Table className="tabular-nums [&_th]:font-medium [&_td]:py-2.5 [&_th]:py-2 [&_th]:px-4 [&_td]:px-4 [&_tr]:border-t">
          <TableHeader className="sticky top-0 bg-[#f5f9f6] text-xs text-[#526964]">
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Views</TableHead>
              <TableHead className="text-right">Visits</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {points.toReversed().map((day) => (
              <TableRow key={day.date} className="hover:bg-[#f7faf8]">
                <TableCell>
                  <time dateTime={day.date.slice(0, 10)}>{day.label}</time>
                </TableCell>
                <TableCell className="text-right">
                  {number.format(day.pageViews)}
                </TableCell>
                <TableCell className="text-right">
                  {number.format(day.uniqueVisitors)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {peak.pageViews > 0 && (
        <p className="border-t bg-[#f5f9f6] px-5 py-4 text-sm">
          Peak day <strong className="ml-1">{peak.label}</strong> ·{" "}
          {number.format(peak.pageViews)}{" "}
          {peak.pageViews === 1 ? "view" : "views"}
        </p>
      )}
    </section>
  )
}

type Row = { label: string; count: number; icon?: ReactNode }

function Breakdown({
  title,
  rows,
  total,
}: {
  title: string
  rows: Row[]
  total: number
}) {
  if (!rows.length) return null
  return (
    <div className="min-w-0 space-y-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="space-y-4">
        {rows.map(({ label, count, icon }) => (
          <li key={label}>
            <div className="mb-2 flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 wrap-anywhere">
                {icon}
                {label}
              </span>
              <span className="shrink-0 tabular-nums">
                {number.format(count)}
                {total > 0 && (
                  <span className="ml-2 text-xs text-[#526964]">
                    {formatPercent((count / total) * 100)}
                  </span>
                )}
              </span>
            </div>
            <Progress
              aria-hidden
              value={count}
              max={Math.max(1, count, total)}
              className="h-1"
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AudienceBreakdown({
  traffic,
}: {
  traffic: ProductTrafficSummary
}) {
  if (
    !traffic.browsers.length &&
    !traffic.devices.length &&
    !traffic.countries.length &&
    !traffic.operatingSystems.length
  )
    return (
      <section className="member-panel member-panel-heading">
        <h2>Audience</h2>
        <p className="text-sm text-[#526964]">
          No audience breakdown available for these dates.
        </p>
      </section>
    )
  const total = traffic.pageViews
  return (
    <section className="member-panel">
      <div className="member-panel-heading border-b">
        <h2>Audience</h2>
        <p className="text-xs text-[#526964]">Views and share of total views</p>
      </div>
      <div className="grid gap-7 p-5 sm:grid-cols-[repeat(auto-fit,minmax(245px,1fr))] xl:gap-10">
        <Breakdown
          title="Countries"
          total={total}
          rows={traffic.countries.map(({ country, code, visitors }) => ({
            label: country,
            count: visitors,
            icon: <FlagIcon code={code} name={country} />,
          }))}
        />
        <Breakdown
          title="Devices"
          total={total}
          rows={traffic.devices.map(({ deviceCategory, visitors }) => ({
            label: deviceCategory,
            count: visitors,
            icon: deviceIcon(deviceCategory),
          }))}
        />
        <Breakdown
          title="Browsers"
          total={total}
          rows={traffic.browsers.map(({ browser, visitors }) => ({
            label: browser,
            count: visitors,
          }))}
        />
        <Breakdown
          title="Operating systems"
          total={total}
          rows={traffic.operatingSystems.map(({ os, visitors }) => ({
            label: os,
            count: visitors,
          }))}
        />
      </div>
    </section>
  )
}

export function CrawlerActivity({
  attention,
}: {
  attention: ProductAiCrawlerAttention | null
}) {
  return (
    <section className="member-panel">
      <div className="member-panel-heading">
        <h2>AI crawler activity</h2>
        {attention && attention.totalRequests > 0 ? (
          <p className="text-sm tabular-nums">
            {number.format(attention.totalRequests)}{" "}
            {attention.totalRequests === 1 ? "request" : "requests"} ·{" "}
            {formatPercent(attention.shareOfProductTraffic)} of traffic ·{" "}
            {attention.activeDays} active{" "}
            {attention.activeDays === 1 ? "day" : "days"}
          </p>
        ) : (
          <p className="text-sm text-[#526964]">
            {attention
              ? "No AI crawler requests recorded for these dates."
              : "Crawler data is temporarily unavailable."}
          </p>
        )}
      </div>
      {attention && attention.totalRequests > 0 && (
        <div className="grid gap-6 border-t p-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
          <AiCrawlerTimeseriesChart
            points={attention.timeseries}
            className="min-w-0 border-0 p-0 shadow-none"
          />
          <div>
            <Breakdown
              title="Crawler types"
              total={attention.totalRequests}
              rows={attention.categories.map(({ category, requests }) => ({
                label: category,
                count: requests,
              }))}
            />
            {attention.managedLabels.length > 0 && (
              <p className="mt-5 text-sm leading-6 wrap-anywhere text-[#526964]">
                {attention.managedLabels.join(" · ")}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
