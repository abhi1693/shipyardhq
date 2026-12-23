"use client"

import { type ReactNode, useLayoutEffect, useRef } from "react"

export function GuidePromotion({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const slot = rail.current
    const reader = slot?.closest(".guide-reader")
    const hero = reader?.querySelector(".guide-reader-intro")
    const contents = reader?.querySelector(".guide-contents-stack")
    if (!slot || !hero || typeof ResizeObserver === "undefined") return

    // Keep the hero alignment even when the rail is too tall to stick.
    const syncRails = () => {
      const height = hero.getBoundingClientRect().height
      const rem = parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      )
      const available = window.innerHeight - 5.25 * rem
      slot.style.setProperty("--guide-hero-height", height + "px")
      // Leave room for the floating chat button on the sponsor side.
      slot.toggleAttribute("data-sticky", height + 5 * rem <= available)
      if (contents) {
        contents.toggleAttribute(
          "data-sticky",
          contents.getBoundingClientRect().height + rem <= available,
        )
      }
    }
    syncRails()
    const observer = new ResizeObserver(syncRails)
    observer.observe(hero, { box: "border-box" })
    if (contents) observer.observe(contents)
    window.addEventListener("resize", syncRails)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", syncRails)
    }
  }, [])

  return (
    <div className="guide-promotion" ref={rail}>
      {children}
    </div>
  )
}
