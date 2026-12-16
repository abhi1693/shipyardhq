"use client"

import dynamic from "next/dynamic"
import {
  createContext,
  useContext,
  type ReactElement,
  type ReactNode,
} from "react"

import { ChartContainer, type ChartConfig } from "@/components/atoms/chart"
import { Skeleton, SkeletonRegion } from "@/components/atoms/skeleton"

import type { AnalyticsBarChartProps } from "./AnalyticsBarChart"
import type {
  AnalyticsLineChartProps,
  AnalyticsLineDefinition,
} from "./AnalyticsLineChart"
import type { AnalyticsPieChartProps } from "./AnalyticsPieChart"

export type { AnalyticsLineDefinition }

type AnalyticsBarChartComponent = <DataPoint extends object>(
  props: AnalyticsBarChartProps<DataPoint>,
) => ReactElement | null

type AnalyticsLineChartComponent = <DataPoint extends object>(
  props: AnalyticsLineChartProps<DataPoint>,
) => ReactElement | null

type AnalyticsPieChartComponent = <DataPoint extends object>(
  props: AnalyticsPieChartProps<DataPoint>,
) => ReactElement | null

// next/dynamic's loading component receives no chart props. Keep the fallback
// scoped to its chart so different heights and legends can coexist on one page.
const ChartFallback = createContext<ReactNode>(null)

function ChartLoadingState() {
  return useContext(ChartFallback)
}

function placeholder(
  {
    config,
    className,
    height,
    showLegend,
    legend,
  }: {
    config: ChartConfig
    className?: string
    height?: number
    showLegend?: boolean
    legend?: ReactNode
  },
  defaultHeight: number,
  defaultLegend = false,
) {
  return (
    <ChartContainer
      config={config}
      className={className}
      showLegend={showLegend ?? defaultLegend}
    >
      <SkeletonRegion label="Loading chart">
        <Skeleton style={{ height: height ?? defaultHeight }} tone="soft" />
      </SkeletonRegion>
      {legend}
    </ChartContainer>
  )
}

const DynamicAnalyticsBarChart = dynamic(
  () =>
    import("./AnalyticsBarChart").then((module) => module.AnalyticsBarChart),
  {
    ssr: false,
    loading: ChartLoadingState,
  },
) as AnalyticsBarChartComponent

const DynamicAnalyticsLineChart = dynamic(
  () =>
    import("./AnalyticsLineChart").then((module) => module.AnalyticsLineChart),
  {
    ssr: false,
    loading: ChartLoadingState,
  },
) as AnalyticsLineChartComponent

const DynamicAnalyticsPieChart = dynamic(
  () =>
    import("./AnalyticsPieChart").then((module) => module.AnalyticsPieChart),
  {
    ssr: false,
    loading: ChartLoadingState,
  },
) as AnalyticsPieChartComponent

export function LazyAnalyticsBarChart<DataPoint extends object>(
  props: AnalyticsBarChartProps<DataPoint>,
) {
  return (
    <ChartFallback value={placeholder(props, 280)}>
      <DynamicAnalyticsBarChart {...props} />
    </ChartFallback>
  )
}

export function LazyAnalyticsLineChart<DataPoint extends object>(
  props: AnalyticsLineChartProps<DataPoint>,
) {
  return (
    <ChartFallback value={placeholder(props, 260, true)}>
      <DynamicAnalyticsLineChart {...props} />
    </ChartFallback>
  )
}

export function LazyAnalyticsPieChart<DataPoint extends object>(
  props: AnalyticsPieChartProps<DataPoint>,
) {
  return (
    <ChartFallback value={placeholder(props, 240)}>
      <DynamicAnalyticsPieChart {...props} />
    </ChartFallback>
  )
}
