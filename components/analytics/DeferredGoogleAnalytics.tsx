"use client"

import { useEffect } from "react"
import {
  DISCOVERY_USAGE_EVENT,
  type DiscoveryUsage,
} from "@/lib/analytics/discoveryEvents"

type GtagCommand = [string, ...unknown[]]
type Gtag = (...args: GtagCommand) => void

interface AnalyticsWindow extends Window {
  dataLayer?: IArguments[]
  gtag?: Gtag
}

function loadGoogleAnalytics(gaId: string) {
  const disabledKey = `ga-disable-${gaId}`
  const analyticsWindow = window as AnalyticsWindow
  const analyticsFlags = window as unknown as Record<string, unknown>

  if (analyticsFlags[disabledKey]) return
  if (document.querySelector(`script[data-shipyard-ga="${gaId}"]`)) return

  analyticsWindow.dataLayer = analyticsWindow.dataLayer ?? []
  analyticsWindow.gtag =
    analyticsWindow.gtag ??
    function gtag() {
      // gtag.js expects queued commands to match the standard snippet shape.
      // eslint-disable-next-line prefer-rest-params
      analyticsWindow.dataLayer?.push(arguments)
    }

  const script = document.createElement("script")
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
    gaId,
  )}`
  script.dataset.shipyardGa = gaId
  document.head.appendChild(script)

  analyticsWindow.gtag("js", new Date())
  analyticsWindow.gtag("config", gaId)
}

export function DeferredGoogleAnalytics({ gaId }: { gaId: string }) {
  useEffect(() => {
    let loaded = false

    const loadOnce = () => {
      if (loaded) return
      loaded = true
      loadGoogleAnalytics(gaId)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        loadOnce()
      }
    }

    function handleDiscoveryUsage(event: Event) {
      if ((window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`])
        return
      loadOnce()
      const usage = (event as CustomEvent<DiscoveryUsage>).detail
      const params = "params" in usage ? usage.params : {}
      ;(window as AnalyticsWindow).gtag?.("event", usage.name, {
        ...params,
        send_to: gaId,
      })
    }
    window.addEventListener(DISCOVERY_USAGE_EVENT, handleDiscoveryUsage)

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
    ]

    events.forEach((eventName) => {
      window.addEventListener(eventName, loadOnce, {
        once: true,
        passive: true,
      })
    })
    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("pagehide", loadOnce, { once: true })

    return () => {
      window.removeEventListener(DISCOVERY_USAGE_EVENT, handleDiscoveryUsage)
      events.forEach((eventName) => {
        window.removeEventListener(eventName, loadOnce)
      })
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("pagehide", loadOnce)
    }
  }, [gaId])

  return null
}
