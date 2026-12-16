"use client"

import { useEffect, useOptimistic, useState } from "react"
import { Skeleton } from "@/components/atoms/skeleton"

export function NavigationProgress() {
  // React clears the optimistic state on commit, interruption or failure, even
  // for redirects where the destination no longer matches the requested URL.
  const [routing, start] = useOptimistic(false)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    const begin = () => start(true)
    const reset = () => setLeaving(false)

    // Full document loads, including ad-isolated links, bypass the app router.
    function navigate(event: NavigateEvent) {
      if (
        event.destination.sameDocument ||
        event.hashChange ||
        event.downloadRequest !== null ||
        !/^https?:/.test(event.destination.url)
      )
        return
      // A redirect can dispatch navigate while the router is rendering.
      // Let it finish and give later listeners a chance to cancel the request.
      queueMicrotask(() => {
        if (event.defaultPrevented || event.signal.aborted) return
        setLeaving(true)
        event.signal.addEventListener("abort", reset, { once: true })
      })
    }
    window.addEventListener("shipyard:navigation-start", begin)
    window.navigation?.addEventListener("navigate", navigate)
    window.addEventListener("pageshow", reset)
    return () => {
      window.removeEventListener("shipyard:navigation-start", begin)
      window.navigation?.removeEventListener("navigate", navigate)
      window.removeEventListener("pageshow", reset)
    }
  }, [start])

  return routing || leaving ? <DelayedProgress /> : null
}

function DelayedProgress() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(true), 160)
    return () => window.clearTimeout(timeout)
  }, [])

  if (!visible) return null
  return (
    <div className="navigation-progress" role="status">
      <span className="sr-only">Loading page</span>
      <Skeleton as="span" radius="none" />
    </div>
  )
}
