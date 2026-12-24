import { Button } from "@/components/atoms/button"
import { Image } from "@/components/atoms/image"
import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { ToolPanel, ToolMetric } from "./ToolWorkspaceUi"

export type Exported = {
  url: string
  width: number
  height: number
  size: number
  filename: string
}

function sizeChange(original: number, exported: number) {
  if (original === exported) return "Same size"
  const change = Math.abs(exported - original) / original
  return `${Number((change * 100).toFixed(1))}% ${exported < original ? "smaller" : "larger"}`
}

export function ImageExportPanel({
  originalSize,
  output,
  iconSize,
  transparentBackground = false,
}: {
  originalSize: number
  output: Exported | null
  iconSize?: number
  transparentBackground?: boolean
}) {
  return (
    <ToolPanel
      id="image-output"
      title="Export preview"
      description={
        output ? (
          <span className="block truncate" title={output.filename}>
            {output.filename}
          </span>
        ) : (
          <SkeletonLine className="w-40 max-w-full" />
        )
      }
      action={
        output ? (
          <Button asChild className="w-40 max-w-full bg-[var(--tool-accent)]">
            <a href={output.url} download={output.filename}>
              Download image
            </a>
          </Button>
        ) : (
          <Skeleton className="h-9 w-40 max-w-full" />
        )
      }
    >
      <div className="tool-metrics mb-5">
        <ToolMetric
          label="Dimensions"
          value={
            output ? (
              `${output.width} × ${output.height}`
            ) : (
              <SkeletonLine className="w-24" />
            )
          }
          detail="pixels"
        />
        <ToolMetric
          label="Original file"
          value={`${(originalSize / 1024).toFixed(1)} KiB`}
        />
        <ToolMetric
          label="Exported file"
          value={
            output ? (
              `${(output.size / 1024).toFixed(1)} KiB`
            ) : (
              <SkeletonLine className="w-20" />
            )
          }
          detail={
            output ? (
              sizeChange(originalSize, output.size)
            ) : (
              <SkeletonLine className="w-24" />
            )
          }
        />
      </div>
      <div
        className={
          transparentBackground
            ? "tool-transparency-preview relative mx-auto aspect-video max-h-80 w-full overflow-hidden rounded-md"
            : "relative mx-auto aspect-video max-h-80 w-full overflow-hidden rounded-md bg-slate-50"
        }
        style={iconSize ? { height: Math.max(96, iconSize) } : undefined}
      >
        {output ? (
          <Image
            src={output.url}
            alt="Exported artwork preview"
            fill
            unoptimized
            className="object-scale-down"
          />
        ) : (
          <SkeletonRegion label="Processing image" className="absolute inset-0">
            <Skeleton className="size-full" />
          </SkeletonRegion>
        )}
      </div>
      {transparentBackground && output && (
        <p className="mt-2 text-xs text-slate-600">
          Checkerboard areas are transparent in the exported image.
        </p>
      )}
    </ToolPanel>
  )
}
