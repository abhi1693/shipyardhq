"use client"

import { useEffect, useState } from "react"

import { Image } from "@/components/atoms/image"
import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { cn } from "@/lib/utils"

type Preview = { file: File } & (
  { src: string; width: number; height: number } | { src: null }
)

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function ToolImagePreview({
  file,
  alt,
  className,
  aspectRatio,
  cropPosition,
  showDetails,
}: {
  file: File
  alt: string
  className?: string
  aspectRatio?: number
  cropPosition?: number
  showDetails?: boolean
}) {
  const [result, setResult] = useState<Preview | null>(null)
  const preview = result?.file === file ? result : null

  useEffect(() => {
    const src = URL.createObjectURL(file)
    const image = new window.Image()
    image.onload = () =>
      setResult({
        file,
        src,
        width: image.naturalWidth,
        height: image.naturalHeight,
      })
    image.onerror = () => setResult({ file, src: null })
    image.src = src
    return () => {
      image.onload = image.onerror = null
      URL.revokeObjectURL(src)
    }
  }, [file])

  return (
    <>
      <div
        className={cn("relative overflow-hidden bg-slate-50", className)}
        style={{ aspectRatio }}
      >
        {!preview ? (
          <SkeletonRegion
            label="Loading image preview"
            className="absolute inset-0"
          >
            <Skeleton className="size-full" />
          </SkeletonRegion>
        ) : preview.src === null ? (
          <p
            role="alert"
            className="absolute inset-0 grid place-items-center p-3 text-center text-sm text-red-700"
          >
            This image couldn’t be opened. Try another file.
          </p>
        ) : (
          <Image
            src={preview.src}
            alt={alt}
            unoptimized
            fill
            className={
              cropPosition === undefined ? "object-contain" : "object-cover"
            }
            style={
              cropPosition === undefined
                ? undefined
                : { objectPosition: `${cropPosition}% ${cropPosition}%` }
            }
          />
        )}
      </div>
      {showDetails && (
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          <span className="truncate" title={file.name}>
            {file.name}
          </span>
          <span className="flex shrink-0 items-center gap-1 tabular-nums">
            {!preview ? (
              <SkeletonLine className="w-20" />
            ) : preview.src ? (
              <span>
                {preview.width} × {preview.height} ·
              </span>
            ) : null}
            <span>{formatFileSize(file.size)}</span>
          </span>
        </div>
      )}
    </>
  )
}
