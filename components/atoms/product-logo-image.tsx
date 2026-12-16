"use client"

import type { ComponentProps } from "react"

import { ResilientImage } from "@/components/atoms/resilient-image"

import shipyardImageLoader from "@/imageLoader"

import { cn } from "@/lib/utils"

type ProductLogoImageProps = Omit<
  ComponentProps<typeof ResilientImage>,
  "alt" | "src" | "fallback"
> & {
  name: string
  optimizationWidth?: number
  src?: string | null
  fallbackClassName?: string
}

export function resolveProductLogoSrc(src?: string | null) {
  const normalized = src?.trim()
  if (!normalized) return null

  try {
    const url = new URL(normalized)
    if (url.hostname === "logo.clearbit.com") return null
    if (
      (url.hostname === "shipyardhq.dev" ||
        url.hostname === "www.shipyardhq.dev") &&
      url.pathname === "/logo.png"
    ) {
      return "/brand.png"
    }
  } catch {
    // Relative and non-URL image paths remain valid Next.js image sources.
  }

  return normalized
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "S"
  )
}

export function ProductLogoImage({
  name,
  src,
  fallbackClassName,
  optimizationWidth,
  ...props
}: ProductLogoImageProps) {
  const resolvedSrc = resolveProductLogoSrc(src)
  const fallback = (
    <span
      data-product-logo-fallback=""
      className={cn(
        "flex h-full w-full items-center justify-center bg-[#e5eeff] text-sm font-bold uppercase text-[#334155]",
        fallbackClassName,
      )}
      aria-label={`${name} logo`}
    >
      {initials(name)}
    </span>
  )

  if (!resolvedSrc) return fallback

  return (
    <ResilientImage
      fallback={fallback}
      {...props}
      loader={
        optimizationWidth
          ? ({ src, quality }) =>
              shipyardImageLoader({ src, width: optimizationWidth, quality })
          : props.loader
      }
      src={resolvedSrc}
      alt={`${name} logo`}
    />
  )
}
