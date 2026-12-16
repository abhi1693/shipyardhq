"use client"

import { useState, type ComponentProps, type ReactNode } from "react"

import { Image } from "@/components/atoms/image"

type ResilientImageProps = ComponentProps<typeof Image> & {
  fallback: ReactNode
}

export function ResilientImage({
  src,
  alt,
  fallback,
  onLoad,
  onError,
  placeholder,
  ...props
}: ResilientImageProps) {
  const [result, setResult] = useState<{
    src: ResilientImageProps["src"]
    failed: boolean
  } | null>(null)

  if (result?.src === src && result.failed) return fallback

  const preview =
    placeholder ??
    (props.blurDataURL || props.fallbackBlurDataURL ? "blur" : "empty")
  const pending = result?.src !== src && preview === "empty"

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      placeholder={preview}
      data-image-pending={pending ? "" : undefined}
      onLoad={(event) => {
        setResult({ src, failed: false })
        onLoad?.(event)
      }}
      onError={(event) => {
        setResult({ src, failed: true })
        onError?.(event)
      }}
    />
  )
}
