import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { resultCardSize, ToolPanel } from "./ToolWorkspaceUi"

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
  if (pages)
    return (
      <SkeletonRegion label="Scanning pages" className="mt-6 space-y-4">
        <SkeletonLine className="w-2/3 text-xl" />
        <div className="divide-y divide-[var(--tool-line)] rounded-xl border border-[var(--tool-line)] bg-white px-4">
          {Array.from({ length: pages + 1 }, (_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 py-4"
            >
              <SkeletonLine className="w-2/5" />
              {[0, 1, 2].map((n) => (
                <SkeletonLine key={n} className="w-10" />
              ))}
            </div>
          ))}
        </div>
      </SkeletonRegion>
    )
  return (
    <SkeletonRegion label="Scanning page" className={resultCardSize.summary}>
      <div className="audit-report audit-page-report">
        <header>
          <div className="audit-overview">
            <Skeleton className="h-12 w-24" />
            <div>
              <SkeletonLine className="w-4/5 text-xl" />
              <SkeletonLine className="mt-1 w-1/2 text-sm" />
            </div>
          </div>
          <SkeletonLine className="mt-3 w-1/2 text-sm" />
          <div className="audit-meta">
            <SkeletonLine className="w-64 max-w-full" />
            <Skeleton className="h-8 w-36" tone="soft" />
          </div>
        </header>{" "}
        <div>
          <div className="audit-filters">
            {[0, 1, 2].map((i) => (
              <SkeletonLine key={i} className="w-16" />
            ))}
          </div>
          <div className="audit-pending-finding">
            <div className="flex min-h-12 items-center justify-between border-b border-[var(--tool-line)]">
              <SkeletonLine className="w-2/5" />
              <SkeletonLine className="w-16 text-sm" />
            </div>
            <div className="space-y-2 py-4">
              <SkeletonLine className="w-2/3" />
              <SkeletonLine className="w-5/6" />
              <SkeletonLine className="w-1/3" />
            </div>
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="audit-fold flex min-h-12 items-center justify-between"
          >
            <SkeletonLine className={i === 1 ? "w-1/3" : "w-1/2"} />
            <Skeleton className="size-3" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  )
}

export function VitalsSkeleton() {
  return (
    <SkeletonRegion
      label="Running PageSpeed"
      className={`space-y-5 ${resultCardSize.report}`}
    >
      <SkeletonLine className="w-3/5 text-2xl" />
      <SkeletonLine className="w-2/5" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex justify-between border-t py-4">
          <SkeletonLine className="w-1/3" />
          <SkeletonLine className="w-1/4" />
        </div>
      ))}
    </SkeletonRegion>
  )
}

export function ToolResultSkeleton({ title }: { title: string }) {
  return (
    <SkeletonRegion label="Preparing result">
      <ToolPanel
        id="result-pending"
        title={title}
        className={resultCardSize.source}
        action={<Skeleton className="h-8 w-36" />}
      >
        <ResultLines />
      </ToolPanel>
    </SkeletonRegion>
  )
}
