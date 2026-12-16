import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { resultCardSize, ToolPanel } from "./ToolWorkspaceUi"

function MetricPlaceholders({ count = 4 }: { count?: number }) {
  return (
    <div className="tool-metrics">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="rounded-lg border border-slate-200 bg-slate-50 p-3"
        >
          <SkeletonLine className="w-3/4 text-xs" />
          <SkeletonLine className="mt-1 w-2/5 text-lg" />
        </div>
      ))}
    </div>
  )
}

function ResultLines() {
  return (
    <div className="space-y-3">
      <SkeletonLine className="w-3/4" />
      <SkeletonLine className="w-11/12" />
      <SkeletonLine className="w-1/2" />
    </div>
  )
}

export function AuditSkeleton({ pages }: { pages?: number }) {
  return (
    <SkeletonRegion
      label={pages ? "Scanning pages" : "Scanning page"}
      className={`space-y-5 ${pages ? resultCardSize.report : resultCardSize.summary}`}
    >
      {Array.from({ length: Math.min(pages ?? 1, 2) }, (_, index) => (
        <div
          key={index}
          className={pages ? "tool-bulk-report space-y-5" : "space-y-5"}
        >
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <SkeletonLine className="w-2/3" />
              <SkeletonLine className="mt-1 w-1/2 text-sm" />
            </div>
            <Skeleton className="h-8 w-40" />
          </div>
          <MetricPlaceholders />
          <div className="py-[0.65rem]">
            <SkeletonLine className="w-40 max-w-full" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  )
}

export function ComparisonSkeleton({ pages }: { pages: number }) {
  return (
    <SkeletonRegion label="Comparing pages" className={resultCardSize.report}>
      <ToolPanel id="comparison-pending" title="Page comparison">
        <div className="tool-comparison">
          {Array.from({ length: pages }, (_, index) => (
            <div key={index} className="tool-comparison-page space-y-6">
              <Skeleton className="h-16" tone="soft" />
              <ResultLines />
              <ResultLines />
            </div>
          ))}
        </div>
      </ToolPanel>
    </SkeletonRegion>
  )
}

export function VitalsSkeleton() {
  return (
    <SkeletonRegion
      label="Running PageSpeed"
      className={`space-y-5 ${resultCardSize.report}`}
    >
      <div className="space-y-3 rounded-2xl border bg-[#eef4ef] p-5 sm:p-6">
        <SkeletonLine className="w-2/5 text-sm" />
        <SkeletonLine className="w-3/4 text-2xl" />
        <SkeletonLine className="w-5/6" />
      </div>
      <ToolPanel id="vitals-pending" title="Lighthouse scores">
        <MetricPlaceholders />
        <div className="mt-5">
          <ResultLines />
        </div>
      </ToolPanel>
    </SkeletonRegion>
  )
}

export function ToolResultSkeleton({
  title,
  image = false,
}: {
  title: string
  image?: boolean
}) {
  return (
    <SkeletonRegion label={image ? "Processing image" : "Preparing result"}>
      <ToolPanel
        id="result-pending"
        title={title}
        className={image ? undefined : resultCardSize.source}
        action={<Skeleton className="h-8 w-36" />}
      >
        {image ? (
          <>
            <MetricPlaceholders count={3} />
            <Skeleton
              tone="soft"
              className="mx-auto mt-5 aspect-video max-h-80 w-full"
            />
          </>
        ) : (
          <ResultLines />
        )}
      </ToolPanel>
    </SkeletonRegion>
  )
}
