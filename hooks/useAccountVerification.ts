"use client"

import { useEffect, useRef, useState } from "react"
import type { useReverification } from "@clerk/nextjs"

export type AccountVerificationRequest = Parameters<
  NonNullable<
    NonNullable<
      Parameters<typeof useReverification>[1]
    >["onNeedsReverification"]
  >
>[0]

export function useAccountVerification() {
  const [request, setRequest] = useState<AccountVerificationRequest | null>(
    null,
  )
  const active = useRef<AccountVerificationRequest | null>(null)
  useEffect(() => () => active.current?.cancel(), [])
  return {
    request,
    options: {
      onNeedsReverification(next: AccountVerificationRequest) {
        if (active.current) {
          next.cancel()
          return
        }
        active.current = next
        setRequest(next)
      },
    },
    close() {
      active.current = null
      setRequest(null)
    },
  }
}
