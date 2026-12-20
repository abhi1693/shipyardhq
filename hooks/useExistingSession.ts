"use client"

import { useClerk, useSession } from "@clerk/nextjs"
import { useEffect, useRef, useState, useCallback } from "react"
import { authNavigation } from "@/lib/auth/navigation"

const attemptKey = "shipyard:session-resume"

function recentlyRedirected() {
  try {
    return Date.now() - Number(sessionStorage.getItem(attemptKey)) < 15000
  } catch {
    // If storage is blocked, require an explicit click to prevent redirect loops.
    return true
  }
}

export function useExistingSession(destination: string) {
  const clerk = useClerk()
  const { session } = useSession()
  const [state, setState] = useState<"idle" | "resuming" | "blocked">("idle")
  const attempt = useRef(0)

  const resume = useCallback(
    async (automatic: boolean) => {
      if (automatic && attempt.current) return
      if (automatic && recentlyRedirected()) {
        setState("blocked")
        return
      }
      const id = ++attempt.current
      setState("resuming")
      try {
        // The form can predate a sign-in completed in another tab.
        const client = clerk.session
          ? clerk.client
          : await clerk.client?.reload()
        const current =
          clerk.session ??
          (client?.signedInSessions.length === 1
            ? client.signedInSessions[0]
            : null)
        if (id !== attempt.current) return
        if (!current) {
          setState("blocked")
          return
        }
        await clerk.setActive({
          session: current.id,
          navigate: (context) => {
            if (id !== attempt.current) return
            try {
              sessionStorage.setItem(attemptKey, String(Date.now()))
            } catch {
              // Manual continuation still works without storage.
            }
            return authNavigation(destination)(context)
          },
        })
      } catch {
        if (id === attempt.current) setState("blocked")
      }
    },
    [clerk, destination],
  )

  useEffect(() => {
    if (!session?.id || state !== "idle") return
    // Skip a discarded render before starting Clerk navigation.
    let visible = true
    queueMicrotask(() => {
      if (visible) void resume(true)
    })
    return () => {
      visible = false
    }
  }, [session?.id, state, resume])

  useEffect(() => {
    if (state !== "resuming") return
    const timer = window.setTimeout(() => {
      attempt.current++
      setState("blocked")
    }, 10000)
    return () => window.clearTimeout(timer)
  }, [state])

  function recover(error: unknown) {
    const payload = error as {
      code?: string
      errors?: { code?: string }[]
    } | null
    if ((payload?.errors?.[0]?.code ?? payload?.code) !== "session_exists")
      return false
    void resume(false)
    return true
  }

  return { state, recover, retry: () => resume(false) }
}
