"use client"

import { commerceEvent, attributionEvent } from "@/lib/analytics/commerce"
import { useEffect } from "react"
import { DISCOVERY_USAGE_EVENT } from "@/lib/analytics/discoveryEvents"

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

    function handleUsage(event: Event) {
      if ((window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`])
        return
      loadOnce()
      const usage = (
        event as CustomEvent<{ name: string; params?: Record<string, unknown> }>
      ).detail
      const params = "params" in usage ? usage.params : {}
      ;(window as AnalyticsWindow).gtag?.("event", usage.name, {
        ...params,
        send_to: gaId,
      })
    }
    function identify(event: Event) {
      if ((window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`])
        return
      loadOnce()
      const tag = (window as AnalyticsWindow).gtag
      if (!tag) return
      event.preventDefault()
      const get = (key: string) =>
        new Promise<unknown>((resolve) => tag("get", gaId, key, resolve))
      void Promise.all([get("client_id"), get("session_id")]).then(
        ([client, session]) => {
          if (client && session)
            (event as CustomEvent).detail({
              gaClient: String(client),
              gaSession: String(session),
            })
        },
      )
    }
    window.addEventListener(attributionEvent, identify)
    window.addEventListener(commerceEvent, handleUsage)
    window.addEventListener(DISCOVERY_USAGE_EVENT, handleUsage)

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
      window.removeEventListener(attributionEvent, identify)
      window.removeEventListener(commerceEvent, handleUsage)
      window.removeEventListener(DISCOVERY_USAGE_EVENT, handleUsage)
      events.forEach((eventName) => {
        window.removeEventListener(eventName, loadOnce)
      })
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("pagehide", loadOnce)
    }
  }, [gaId])

  return null
}
