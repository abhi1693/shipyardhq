"use client"

import { useState, type ReactNode } from "react"
import NextImage, { type ImageProps as NextImageProps } from "next/image"

const DEFAULT_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjZWVlZWVlIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxIiBoZWlnaHQ9IjEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIHJ4PSIwLjIiLz48L3N2Zz4="

type Props = Omit<NextImageProps, "placeholder" | "priority"> & {
  /**
   * Optional art-directed sources rendered as <source> inside a <picture>.
   */
  sources?: Array<{
    media?: string
    srcSet: string
    sizes?: string
    type?: string
  }>
  /**
   * Optional blur data to use when placeholder='blur'. Falls back to a tiny gray
   * data URI so remote assets still get a blur effect.
   */
  blurDataURL?: string
  /**
   * Use a provided preview instead of a shimmer while the image loads.
   */
  placeholder?: Extract<NextImageProps["placeholder"], "blur" | "empty">
  /**
   * Override for blur fallback.
   */
  fallbackBlurDataURL?: string
  /** Replacement content for a failed image, including art-directed sources. */
  fallback?: ReactNode
  /**
   * Convenience flag to set eager loading + high fetch priority without using
   * the deprecated Next.js `priority` prop.
   */
  eager?: boolean
}

export function Image({
  src,
  alt = "",
  fallback,
  onLoad,
  onError,
  onErrorCapture,
  eager = false,
  loading,
  fetchPriority,
  placeholder,
  blurDataURL,
  fallbackBlurDataURL,
  sources,
  unoptimized,
  ...props
}: Props) {
  const [result, setResult] = useState<{
    src: Props["src"]
    failed: boolean
  } | null>(null)
  if (result?.src === src && result.failed && fallback !== undefined)
    return fallback

  const shouldEager = eager || loading === "eager" || fetchPriority === "high"
  const resolvedLoading = shouldEager ? "eager" : (loading ?? "lazy")
  const resolvedFetchPriority =
    fetchPriority ?? (shouldEager ? ("high" as const) : ("auto" as const))
  const resolvedPlaceholder =
    placeholder ?? (blurDataURL || fallbackBlurDataURL ? "blur" : "empty")
  const resolvedBlur =
    resolvedPlaceholder === "blur"
      ? blurDataURL || fallbackBlurDataURL || DEFAULT_BLUR_DATA_URL
      : undefined

  const pending =
    result?.src !== src &&
    resolvedPlaceholder === "empty" &&
    !(typeof src === "string" && /^(data|blob):/.test(src))

  const imageNode = (
    <NextImage
      {...props}
      src={src}
      alt={alt}
      data-image-pending={pending ? "" : undefined}
      onLoad={(event) => {
        // A request that failed before hydration is already complete. Inspect it
        // here instead of opting every image into a second request on mount.
        const img = event.currentTarget
        if (img.complete && !img.naturalWidth) {
          setResult({ src, failed: true })
          return
        }
        if (pending) setResult({ src, failed: false })
        onLoad?.(event)
      }}
      onErrorCapture={(event) => {
        setResult({ src, failed: true })
        onErrorCapture?.(event)
      }}
      onError={onError}
      unoptimized={unoptimized}
      loading={resolvedLoading}
      fetchPriority={resolvedFetchPriority}
      placeholder={resolvedPlaceholder}
      blurDataURL={resolvedBlur}
    />
  )

  if (!sources?.length) return imageNode

  return (
    <picture>
      {sources.map((source, index) => (
        <source key={index} {...source} />
      ))}
      {imageNode}
    </picture>
  )
}
