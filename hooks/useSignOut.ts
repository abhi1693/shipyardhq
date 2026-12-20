"use client"

import { useClerk } from "@clerk/nextjs"
import { useState } from "react"

export function useSignOut() {
  const clerk = useClerk()
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle")
  const pending = state === "pending"

  async function signOut(redirectUrl: string) {
    if (pending) return
    setState("pending")
    try {
      await clerk.signOut({ redirectUrl })
      setState("idle")
    } catch {
      setState("failed")
    }
  }

  return {
    signOut,
    pending,
    error: state === "failed" ? "Couldn’t sign out. Please try again." : null,
  }
}
