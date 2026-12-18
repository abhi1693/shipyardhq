"use client"

import { Button } from "@/components/atoms/button"
import { useState, type ReactNode } from "react"
import { Eye, Users, MousePointerClick, CalendarClock } from "lucide-react"
import { LazyAnalyticsLineChart } from "@/components/molecules/LazyAnalyticsCharts"
import type { getProductTrafficSummary } from "@/lib/server/analytics/productTrafficSummary"

type Traffic = Awaited<ReturnType<typeof getProductTrafficSummary>> & {
  clicks: number
}
const config = {
  views: { label: "Page views", color: "#24614f" },
  uniqueVisitors: { label: "Visits", color: "#b46532" },
}
const numbers = new Intl.NumberFormat("en-US")
export function MemberAnalyticsCharts({
  traffic,
  heading,
  publishedAt,
}: {
  traffic: Omit<Traffic, "change">
  heading?: ReactNode
  publishedAt?: Date | null
}) {
  const [metric, setMetric] = useState<"views" | "uniqueVisitors" | null>(null)
  const lines = (["views", "uniqueVisitors"] as const)
    .filter((key) => !metric || key === metric)
    .map((dataKey) => ({ dataKey, strokeWidth: 2, isAnimationActive: false }))
  const first = traffic.points[0]
  const last = traffic.points.at(-1)
  if (!first || !last)
    return (
      <section className="member-panel">
        {heading}
        <p className="p-5 text-sm" role="status">
          No traffic report is available yet.
        </p>
      </section>
    )
  const period =
    first.date === last?.date ? first.label : `${first.label} – ${last?.label}`
  if (
    publishedAt &&
    last &&
    publishedAt.toISOString().slice(0, 10) > last.date &&
    !traffic.views &&
    !traffic.visitors
  ) {
    const published = publishedAt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    })
    return (
      <section className="member-panel">
        {heading}
        <div className="flex items-start gap-4 p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#edf5f0] text-primary">
            <CalendarClock size={20} aria-hidden />
          </span>
          <div className="space-y-1 text-sm">
            <h3 className="font-semibold">
              Your first traffic report is pending
            </h3>
            <p className="leading-6 text-[#526964]">
              Your listing went live on {published}. The latest report covers
              visits through {last.label}.
            </p>
            {traffic.clicks > 0 && (
              <p className="font-medium">
                {numbers.format(traffic.clicks)} website{" "}
                {traffic.clicks === 1 ? "click" : "clicks"} so far
              </p>
            )}
          </div>
        </div>
      </section>
    )
  }
  return (
    <section className="member-panel">
      {heading}
      <dl className="member-metrics">
        {[
          { label: "Page views", value: traffic.views, icon: Eye },
          { label: "Visits", value: traffic.visitors, icon: Users },
          {
            label: "Website clicks",
            value: traffic.clicks,
            icon: MousePointerClick,
          },
        ].map(({ label, value, icon: Icon }, i) => (
          <div key={label}>
            <dt>
              <Icon aria-hidden className="size-4" />
              {label}
            </dt>
            <dd>{numbers.format(value)}</dd>
            <dd className="text-xs text-[#526964]">
              {i === 2 ? "All time" : period}
            </dd>
          </div>
        ))}
      </dl>
      {!(traffic.views || traffic.visitors) ? (
        <p className="bg-[#f7faf8] px-5 py-3 text-sm text-[#526964]">
          No visits recorded from {first.label} through {last?.label}.
        </p>
      ) : (
        <>
          <div className="member-panel-heading">
            {heading ? (
              <h3 className="text-sm font-medium">Daily activity</h3>
            ) : (
              <h2>Listing traffic</h2>
            )}
            <div className="flex gap-3">
              {(["views", "uniqueVisitors"] as const).map((key) => (
                <Button
                  variant="ghost"
                  size="auto"
                  key={key}
                  type="button"
                  aria-pressed={!metric || metric === key}
                  className="flex min-h-8 cursor-pointer items-center gap-1.5 text-xs font-medium aria-[pressed=false]:line-through"
                  onClick={() =>
                    setMetric(
                      metric
                        ? null
                        : key === "views"
                          ? "uniqueVisitors"
                          : "views",
                    )
                  }
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ background: config[key].color }}
                  />
                  {config[key].label}
                </Button>
              ))}
            </div>
          </div>
          <div className="px-2 pb-4 sm:px-4">
            <LazyAnalyticsLineChart
              showLegend={false}
              className="min-h-[260px] border-0 bg-transparent p-0 shadow-none"
              data={traffic.points}
              config={config}
              lines={lines}
              yTickFormatter={numbers.format}
              tooltipFormatter={numbers.format}
              cursorStroke="#93b9aa"
              margin={{ left: 0, right: 12, top: 10, bottom: 0 }}
            />
          </div>
        </>
      )}
    </section>
  )
}
