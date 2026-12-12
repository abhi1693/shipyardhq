"use client"

import { useState, type ReactNode } from "react"
import { Eye, Users, MousePointerClick } from "lucide-react"
import { LazyAnalyticsLineChart } from "@/components/molecules/LazyAnalyticsCharts"
import type { getMemberTrafficOverview } from "@/actions/member/overview/actions"

type Traffic = NonNullable<
  Awaited<ReturnType<typeof getMemberTrafficOverview>>["traffic"]
>
const config = {
  views: { label: "Page views", color: "#24614f" },
  uniqueVisitors: { label: "Visitors", color: "#b46532" },
}
const numbers = new Intl.NumberFormat("en-US")
export function MemberAnalyticsCharts({
  traffic,
  heading,
  rangeDays = traffic.points.length,
}: {
  traffic: Traffic
  heading?: ReactNode
  rangeDays?: number
}) {
  const [metric, setMetric] = useState<"views" | "uniqueVisitors" | null>(null)
  const lines = (["views", "uniqueVisitors"] as const)
    .filter((key) => !metric || key === metric)
    .map((dataKey) => ({ dataKey, strokeWidth: 2, isAnimationActive: false }))
  return (
    <section className="member-panel">
      {heading}
      <dl className="member-metrics">
        {[
          { label: "Page views", value: traffic.views, icon: Eye },
          { label: "Visitors", value: traffic.visitors, icon: Users },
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
              {i === 2 ? "All time" : `Last ${rangeDays} days`}
            </dd>
          </div>
        ))}
      </dl>
      {heading && !(traffic.views || traffic.visitors) ? (
        <p className="bg-[#f7faf8] px-5 py-3 text-sm text-[#526964]">
          No visits recorded during this period.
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
                <button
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
                </button>
              ))}
            </div>
          </div>
          <div className="px-2 pb-4 sm:px-4">
            {traffic.views || traffic.visitors ? (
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
            ) : (
              <p className="grid min-h-40 place-items-center rounded-lg bg-[#f5f8f6] p-5 text-center text-sm text-[#526964]">
                No listing visits in this period.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  )
}
