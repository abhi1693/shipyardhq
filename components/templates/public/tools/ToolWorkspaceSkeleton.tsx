import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import {
  AuditExample,
  AuditScope,
} from "@/components/organisms/tools/AuditIntro"
import { ToolInputPanel } from "@/components/organisms/tools/ToolWorkspaceUi"
import {
  sourceUtilities,
  usesMultilineSource,
} from "@/lib/tools/source-utilities"
import {
  IMAGE_TOOL_SLUGS,
  SOURCE_TOOL_SLUGS,
  type FreeToolSlug,
} from "@/lib/tools/types"

function Field({
  height = "h-9",
  example,
}: {
  height?: string
  example?: string
}) {
  return (
    <div className="min-w-0 flex-1 space-y-2">
      <SkeletonLine className="w-24 max-w-full text-sm" />
      {example ? (
        // The source editor grows to fit its example, even before typing.
        <Skeleton
          tone="soft"
          className="min-h-16 border border-transparent px-3 py-2 text-base wrap-break-word whitespace-pre-wrap md:text-sm"
        >
          <span className="invisible">{example}</span>
        </Skeleton>
      ) : (
        <Skeleton tone="soft" className={height} />
      )}
    </div>
  )
}

function FieldPair({
  height,
  gap = "gap-5",
}: {
  height?: string
  gap?: string
}) {
  return (
    <div className={`grid sm:grid-cols-2 ${gap}`}>
      <Field height={height} />
      <Field height={height} />
    </div>
  )
}

function Inputs({ slug }: { slug: FreeToolSlug }) {
  const source = SOURCE_TOOL_SLUGS.find((item) => item === slug)
  const submit = <Skeleton className="h-9 w-32" />
  if (source) {
    const tool = sourceUtilities[source]
    return (
      <div className="space-y-4">
        {tool.fields ? (
          <FieldPair gap="gap-3" />
        ) : (
          <Field
            example={usesMultilineSource(source) ? tool.example : undefined}
          />
        )}
        {(tool.secondText || tool.option) && <Field />}
        {submit}
      </div>
    )
  }
  if (IMAGE_TOOL_SLUGS.some((item) => item === slug)) {
    return (
      <div className="space-y-4">
        <Field />
        {slug !== "open-graph-image-maker" && <Field />}
        {slug === "landing-image-resizer" && <Field />}
        {[
          "web-image-optimizer",
          "image-cropper",
          "open-graph-image-maker",
        ].includes(slug) && <Field height="h-6" />}
        {submit}
      </div>
    )
  }
  if (slug === "core-web-vitals-checker") {
    return (
      <div className="flex flex-wrap items-end gap-3">
        {["min-w-0 flex-[1_1_16rem]", "w-32"].map((width) => (
          <div key={width} className={width}>
            <SkeletonLine className="w-20" />
            <Skeleton className="h-9" tone="soft" />
          </div>
        ))}
        <Skeleton className="h-9 w-34" />
        <div className="flex w-full items-center gap-2">
          <Skeleton className="size-4" />
          <SkeletonLine className="w-3/4 max-w-56 text-sm" />
        </div>
      </div>
    )
  }
  if (slug === "word-counter" || slug === "keyword-density-checker") {
    return (
      <div className="space-y-5">
        <Field height="h-40 sm:h-52" />
        {slug === "keyword-density-checker" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field />
            <Skeleton className="h-10 self-end" tone="soft" />
          </div>
        )}
      </div>
    )
  }
  if (slug === "color-contrast-checker") {
    return <FieldPair gap="gap-4" />
  }
  if (slug === "utm-builder") {
    return (
      <div className="space-y-5">
        <Field height="h-11" />
        <FieldPair height="h-10" />
        <Field height="h-10" />
        <FieldPair height="h-10" />
      </div>
    )
  }
  if (slug === "bulk-seo-audit" || slug === "seo-comparison") {
    return (
      <div className="space-y-4">
        <Field height={slug === "bulk-seo-audit" ? "h-48" : "h-40"} />
        <Skeleton className="h-9 w-36" />
      </div>
    )
  }
  if (slug === "launch-url-qr-code") {
    return (
      <div className="space-y-4">
        <Field />
        {submit}
      </div>
    )
  }
  if (
    slug === "seo-audit-checklist" ||
    slug === "robots-txt-ai-crawler-generator"
  ) {
    return (
      <div className="space-y-5">
        <SkeletonLine className="w-1/2 text-lg" />
        {Array.from({ length: 9 }, (_, index) => (
          <div key={index} className="flex items-start gap-3">
            <Skeleton className="mt-0.5 size-5 shrink-0" />
            <div className="flex-1">
              <SkeletonLine className="w-1/3" />
              <SkeletonLine className="w-5/6 text-sm" />
            </div>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="space-y-5">
      <Field height="h-11" />
      <Field height="h-32" />
      <Field height="h-11" />
      <FieldPair height="h-10" />
      {submit}
    </div>
  )
}

export function ToolWorkspaceSkeleton({ slug }: { slug: FreeToolSlug }) {
  if (slug === "seo-audit")
    return (
      <SkeletonRegion label="Loading tool">
        <div id="tool">
          <div className="audit-form" data-tool-input>
            <SkeletonLine className="w-20" />
            <div>
              <Skeleton tone="soft" border="subtle" className="h-12" />
              <Skeleton tone="brand" className="h-12" />
            </div>
            <AuditScope />
          </div>
          <AuditExample />
        </div>
      </SkeletonRegion>
    )
  return (
    <SkeletonRegion
      label="Loading tool"
      className="tool-main content-start max-[970px]:min-h-svh"
    >
      <div id="tool">
        <ToolInputPanel
          action={
            slug === "utm-builder" ? (
              <Skeleton className="h-[26px] w-40" />
            ) : undefined
          }
        >
          <Inputs slug={slug} />
        </ToolInputPanel>
      </div>
      <div className="tool-launch">
        <div className="w-full max-w-96">
          <SkeletonLine className="w-1/2 text-xl" />
          <SkeletonLine className="mt-1.5 w-full text-sm" />
        </div>
        <div>
          <Skeleton className="h-[42px] w-44" tone="brand" />
          <SkeletonLine className="w-28 text-sm" />
        </div>
      </div>
      <div className="space-y-5">
        <SkeletonLine className="w-48 text-xl" />
        {[0, 1, 2].map((index) => (
          <div key={index}>
            <SkeletonLine className="mb-1.5 w-1/3 text-lg" />
            <SkeletonLine className="w-full" />
            <SkeletonLine className="w-4/5" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  )
}
