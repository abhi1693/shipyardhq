"use client"

import { useEffect, useState } from "react"

export function RegistrationDelayNotice() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 15000)
    return () => window.clearTimeout(timer)
  }, [])

  if (!slow) return null
  return (
    <p role="status" className="mb-4 text-sm text-[#43474c]">
      This is taking longer than usual. Finish any security check shown on this
      page. If you are still waiting,{" "}
      <button
        type="button"
        className="underline"
        onClick={() => window.location.reload()}
      >
        refresh to check your progress
      </button>
      .
    </p>
  )
}
