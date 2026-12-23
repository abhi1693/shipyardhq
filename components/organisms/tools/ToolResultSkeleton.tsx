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
  return (
    <SkeletonRegion
      label={pages ? "Scanning pages" : "Scanning page"}
      className={`space-y-5 ${pages ? resultCardSize.report : resultCardSize.summary}`}
    >
      {Array.from({ length: Math.min(pages ?? 1, 2) }, (_, index) => (
        <div key={index} className={pages ? "tool-bulk-report" : undefined}>
          <div
            className={
              pages ? "audit-report" : "audit-report audit-page-report"
            }
          >
            <header>
              {!pages ? (
                <div className="audit-overview">
                  <Skeleton className="h-12 w-24" />
                  <div>
                    <SkeletonLine className="w-4/5 text-xl" />
                    <SkeletonLine className="mt-1 w-1/2 text-sm" />
                  </div>
                </div>
              ) : (
                <div className="audit-headline">
                  <SkeletonLine className="w-3/5 text-xl" />
                  <SkeletonLine className="w-14 text-lg" />
                </div>
              )}
              {pages && <SkeletonLine className="mt-3 w-2/5 text-sm" />}
              <SkeletonLine className="mt-3 w-1/2 text-sm" />
              <div className="audit-meta">
                <SkeletonLine className="w-64 max-w-full" />
                <Skeleton className="h-8 w-36" tone="soft" />
              </div>
              {pages && (
                <div className="audit-counts">
                  {Array.from({ length: 4 }, (_, i) => (
                    <SkeletonLine key={i} className="w-16" />
                  ))}
                </div>
              )}
            </header>
            {!pages && (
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
            )}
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
        </div>
      ))}
    </SkeletonRegion>
  )
}

export function VitalsSkeleton() {
  return (
    <SkeletonRegion
      label="Running PageSpeed"
      className={`space-y-5 ${resultCardSize.report}`}
    >
      <div className="overflow-hidden rounded-2xl border bg-white">
        <div className="space-y-3 bg-[#eef4ef] p-5 sm:p-6">
          <SkeletonLine className="w-2/5 text-sm" />
          <SkeletonLine className="w-3/4 text-2xl" />
          <SkeletonLine className="w-5/6" />
          <SkeletonLine className="w-1/3" />
        </div>
        <SkeletonLine className="mx-6 my-5 w-48 max-w-[70%]" />
      </div>
      <ToolPanel id="vitals-pending" title="Lighthouse scores">
        <div className="grid grid-cols-2 gap-4 min-[621px]:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="grid justify-items-center gap-2">
              <Skeleton radius="full" className="size-[4.2rem]" />
              <SkeletonLine className="w-24 max-w-full" />
              <Skeleton className="h-5 w-14" tone="soft" />
            </div>
          ))}
        </div>
        <SkeletonLine className="mt-5 w-2/3 text-sm" />
      </ToolPanel>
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
