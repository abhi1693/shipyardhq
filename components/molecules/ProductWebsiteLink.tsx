"use client"

import type { ComponentProps, MouseEvent } from "react"

export function ProductWebsiteLink({
  href,
  productSlug,
  trackWithBeacon,
  rel,
  className,
  children,
  onClick,
  onAuxClick,
  ...props
}: ComponentProps<"a"> & {
  href: string
  productSlug: string
  trackWithBeacon: boolean
  rel: string
}) {
  const endpoint = trackWithBeacon
    ? `/api/products/${encodeURIComponent(productSlug)}/website-click`
    : undefined

  function trackWebsiteClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!endpoint || event.defaultPrevented) return

    // This activation is measured by JS. Let the browser use ping for
    // navigations that do not dispatch a click to this component.
    const anchor = event.currentTarget
    anchor.removeAttribute("ping")
    window.setTimeout(() => {
      if (anchor.isConnected) anchor.setAttribute("ping", endpoint)
    }, 0)
    if (
      typeof navigator.sendBeacon === "function" &&
      navigator.sendBeacon(endpoint)
    ) {
      return
    }

    void fetch(endpoint, { method: "POST", keepalive: true }).catch(() => {})
  }

  return (
    <a
      {...props}
      key={endpoint}
      href={href}
      ping={endpoint}
      target="_blank"
      rel={rel}
      className={className}
      onClick={(event) => {
        onClick?.(event)
        trackWebsiteClick(event)
      }}
      onAuxClick={(event) => {
        onAuxClick?.(event)
        if (event.button === 1) trackWebsiteClick(event)
      }}
    >
      {children}
    </a>
  )
}
