"use client"

import { useEffect } from "react"

export function LaunchEditionAnchor() {
  useEffect(() => {
    if (window.location.hash && window.scrollY === 0) {
      const target = document.querySelector(
        "#launch-board:target, .edition-rows :target",
      )
      target?.scrollIntoView({ block: "start" })
    }
  }, [])

  return null
}
