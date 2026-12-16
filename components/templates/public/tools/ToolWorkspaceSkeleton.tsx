import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { ToolInputPanel } from "@/components/organisms/tools/ToolWorkspaceUi"
import {
  IMAGE_TOOL_SLUGS,
  SOURCE_TOOL_SLUGS,
  type FreeToolSlug,
} from "@/lib/tools/types"

function Field({ height = "h-9" }: { height?: string }) {
  return (
    <div className="min-w-0 flex-1 space-y-2">
      <SkeletonLine className="w-24 text-sm" />
      <Skeleton tone="soft" className={height} />
    </div>
  )
}

function Inputs({ slug }: { slug: FreeToolSlug }) {
  if (slug === "seo-audit") {
    return (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field height="h-11" />
        <Skeleton className="h-11 sm:w-28" />
      </div>
    )
  }
  if (slug === "core-web-vitals-checker") {
    return (
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-[1_1_16rem]">
          <Field />
        </div>
        <div className="w-32">
          <Field />
        </div>
        <Skeleton className="h-9 w-34" />
        <div className="w-full">
          <SkeletonLine className="w-3/4 max-w-56 text-sm" />
        </div>
      </div>
    )
  }
  if (slug === "word-counter" || slug === "keyword-density-checker") {
    return <Field height="h-46 sm:h-52" />
  }
  if (slug === "bulk-seo-audit" || slug === "seo-comparison") {
    return (
      <div className="space-y-4">
        <Field height={slug === "bulk-seo-audit" ? "h-48" : "h-40"} />
        <Skeleton className="h-9 w-36" />
      </div>
    )
  }
  const single =
    SOURCE_TOOL_SLUGS.some((item) => item === slug) ||
    slug === "launch-url-qr-code"
  const image = IMAGE_TOOL_SLUGS.some((item) => item === slug)
  return (
    <div className="space-y-4">
      <Field />
      {!single && <Field height={image ? "h-9" : "h-32"} />}
      {!single && !image && <Field />}
      <Skeleton className="h-9 w-32" />
    </div>
  )
}

export function ToolWorkspaceSkeleton({ slug }: { slug: FreeToolSlug }) {
  return (
    <SkeletonRegion label="Loading tool">
      <ToolInputPanel>
        <Inputs slug={slug} />
      </ToolInputPanel>
    </SkeletonRegion>
  )
}
