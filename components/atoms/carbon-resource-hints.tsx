"use client"

import { preconnect, preload } from "react-dom"
import { CARBON_SCRIPT_URL, CARBON_SERVING_ORIGIN } from "@/lib/ads/config"

export function CarbonResourceHints() {
  if (typeof window === "undefined") {
    preconnect(CARBON_SERVING_ORIGIN, { crossOrigin: "anonymous" })
    preload(CARBON_SCRIPT_URL, { as: "script", fetchPriority: "low" })
  }
  return null
}
