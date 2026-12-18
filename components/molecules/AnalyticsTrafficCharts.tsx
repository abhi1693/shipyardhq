"use client"

import { useState } from "react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { formatPublicCount } from "@/lib/analytics/publicDisplay"

const compact = new Intl.NumberFormat("en-US", { notation: "compact" })

type ChartPoint = {
  label: string
  visits: number | null
}
export type HourlyPoint = {
  weekday: number
  weekdayLabel: string
  hour: number
  visits: number
}

function TrafficPlot({ points, unit }: { points: ChartPoint[]; unit: string }) {
  return (
    <div
      className="traffic-plot"
      role="group"
      aria-label={`Visits by ${unit.toLowerCase()}`}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart
          data={points}
          margin={{ top: 12, right: 12, bottom: 2, left: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="#d9e4dd"
            strokeDasharray="3 4"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tickMargin={9}
            minTickGap={24}
            tick={{ fontSize: 12, fill: "#50645e" }}
          />
          <YAxis
            width={45}
            domain={[0, "auto"]}
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => compact.format(v)}
            tick={{ fontSize: 12, fill: "#50645e" }}
          />
          <Tooltip
            formatter={(v) => formatPublicCount(Number(v))}
            cursor={{ stroke: "#84998b" }}
            contentStyle={{ borderRadius: 8, borderColor: "#c6d6cc" }}
          />
          <Area
            type="linear"
            dataKey="visits"
            name="Visits"
            stroke="#286b55"
            strokeWidth={2.5}
            fill="#286b55"
            fillOpacity={0.11}
            dot={
              points.length === 1 ||
              points.some((point) => point.visits == null)
                ? { r: 2 }
                : false
            }
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function TrafficTrend({ points }: { points: ChartPoint[] }) {
  return (
    <section className="traffic-trend" aria-label="Daily visits">
      <h2>Daily visits</h2>
      <TrafficPlot points={points} unit="Date" />
    </section>
  )
}

export function HourlyActivity({ points }: { points: HourlyPoint[] }) {
  const [weekday, setWeekday] = useState(0)
  if (!points.some((point) => point.visits))
    return (
      <p className="traffic-empty">
        No hourly activity was recorded for this period.
      </p>
    )
  const days = [
    ...new Map(
      points.map((point) => [point.weekday, point.weekdayLabel]),
    ).entries(),
  ].sort(([a], [b]) => a - b)
  const selected = days.some(([day]) => day === weekday) ? weekday : days[0][0]
  const hours = points
    .filter((point) => point.weekday === selected)
    .sort((a, b) => a.hour - b.hour)
    .map((point) => ({
      visits: point.visits,
      label: `${String(point.hour).padStart(2, "0")}:00`,
    }))
  return (
    <>
      <div className="traffic-chart-heading">
        <p>Visits by hour, totaled across each weekday (UTC).</p>
        <div className="traffic-selector" role="group" aria-label="Weekday">
          {days.map(([day, label]) => (
            <button
              key={day}
              type="button"
              aria-label={label}
              aria-pressed={selected === day}
              onClick={() => setWeekday(day)}
            >
              {label.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>
      <TrafficPlot points={hours} unit="Hour (UTC)" />
    </>
  )
}
