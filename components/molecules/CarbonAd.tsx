"use client"

import { useEffect, useRef, useState } from "react"
import { Skeleton, SkeletonLine } from "@/components/atoms/skeleton"
import { CarbonResourceHints } from "@/components/atoms/carbon-resource-hints"

import { CARBON_COVER_SCRIPT_URL, CARBON_SCRIPT_URL } from "@/lib/ads/config"
import { claimAdDocument } from "@/lib/ads/document"
import { isCarbonAdPath } from "@/lib/ads/placement"
import { cn } from "@/lib/utils"

export function PlacementSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-[155px] w-full max-w-[400px] items-center gap-4 rounded-lg border border-[#e2ebe8] p-4"
    >
      <Skeleton className="h-24 w-1/3 max-w-28" tone="muted" />
      <div className="min-w-0 flex-1">
        <SkeletonLine className="w-2/3" />
        <SkeletonLine className="mt-2 w-full text-sm" />
        <SkeletonLine className="w-4/5 text-sm" />
      </div>
    </div>
  )
}

export function CarbonAd({
  pathname,
  variant = "standard",
  deferUntilVisible = false,
  placeholderTimeoutMs = 8000,
  className,
}: {
  pathname: string
  variant?: "standard" | "banner" | "cover"
  deferUntilVisible?: boolean
  placeholderTimeoutMs?: number
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<
    "waiting" | "loading" | "settled" | "duplicate"
  >("waiting")
  const cover = variant === "cover"
  const scriptUrl = cover ? CARBON_COVER_SCRIPT_URL : CARBON_SCRIPT_URL
  const eligible = isCarbonAdPath(pathname)

  useEffect(() => {
    const container = containerRef.current
    const host = hostRef.current
    if (!container || !host || !eligible) return
    const lazy =
      (pathname === "/" || deferUntilVisible) &&
      typeof IntersectionObserver !== "undefined"
    let inView = !lazy
    let started = false
    let animationFrame: number | undefined
    let script: HTMLScriptElement | undefined
    let creative: MutationObserver | undefined
    let deadline: number | undefined
    const stopWatching = () => {
      creative?.disconnect()
      window.clearTimeout(deadline)
    }
    const settle = () => {
      stopWatching()
      setPhase("settled")
    }
    const load = () => {
      if (started || !inView || !container.getBoundingClientRect().width) return
      if (!isCarbonAdPath(location.pathname) || !claimAdDocument()) return
      started = true
      observer.disconnect()
      visibilityObserver?.disconnect()
      // Keep the claim for the document's lifetime, including no-fill, failure,
      // and remounts. A second component must never request another Carbon ad.
      if (
        document.documentElement.dataset.carbonAdRequested ||
        document.getElementById("_carbonads_js")
      ) {
        setPhase("duplicate")
        return
      }
      document.documentElement.dataset.carbonAdRequested = "true"
      script = document.createElement("script")
      script.async = true
      script.type = "text/javascript"
      script.id = "_carbonads_js"
      script.src = scriptUrl
      // Script load precedes the creative. Stop the placeholder after a
      // no-fill or blocked request without cancelling or repeating the embed.
      setPhase("loading")
      creative = new MutationObserver(() => {
        if (host.querySelector("#carbonads, #carbon-cover")) settle()
      })
      creative.observe(host, { childList: true, subtree: true })
      deadline = window.setTimeout(settle, placeholderTimeoutMs)
      script.addEventListener("error", settle, { once: true })
      host.appendChild(script)
    }
    const observer = new ResizeObserver(() => {
      if (started || animationFrame !== undefined) return
      // DOM changes must happen outside ResizeObserver's delivery cycle.
      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = undefined
        load()
      })
    })
    const visibilityObserver = lazy
      ? new IntersectionObserver((entries) => {
          inView = entries.some((entry) => entry.isIntersecting)
          if (inView) load()
        })
      : null
    visibilityObserver?.observe(container)
    observer.observe(container)
    // Strict Mode's first setup is cleaned up before this task can request ads.
    const timer = window.setTimeout(load, 0)
    return () => {
      window.clearTimeout(timer)
      if (animationFrame !== undefined) {
        window.cancelAnimationFrame(animationFrame)
      }
      observer.disconnect()
      visibilityObserver?.disconnect()
      stopWatching()
      script?.removeEventListener("error", settle)
      host.replaceChildren()
    }
  }, [eligible, pathname, scriptUrl, deferUntilVisible, placeholderTimeoutMs])

  if (!eligible || phase === "duplicate") return null

  return (
    <>
      {pathname !== "/" && !deferUntilVisible && (
        <CarbonResourceHints scriptUrl={scriptUrl} />
      )}
      <div
        ref={containerRef}
        style={
          cover || (pathname === "/" && phase === "settled")
            ? undefined
            : { minHeight: 155 }
        }
        className={cn(
          "relative w-full max-w-[400px] text-left",
          variant !== "banner" && "mx-auto lg:mx-0",
          className,
        )}
        data-carbon-placement
        role="group"
        aria-label="Advertisement via Carbon"
        aria-busy={phase !== "settled"}
      >
        <div ref={hostRef} style={cover ? { minHeight: 280 } : undefined} />
        {phase === "loading" && (
          <div className="pointer-events-none absolute inset-x-0 top-0">
            <PlacementSkeleton />
          </div>
        )}
      </div>
    </>
  )
}
