"use client"

import { useRef, useState } from "react"
import { useExistingSession } from "@/hooks/useExistingSession"
import { useSocialSignIn } from "@/hooks/useSocialSignIn"
import type { ChallengeMethod } from "@/lib/auth/challenge-method"
import { getErrorMessage } from "@/lib/auth/form-error"

type AuthAction = "submit" | "resend" | "reset" | ChallengeMethod

export function useAuthActions(destination: string) {
  const existing = useExistingSession(destination)
  const social = useSocialSignIn(destination, existing.recover)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState<AuthAction | null>(null)
  const working = useRef(false)

  async function run(name: AuthAction, action: () => Promise<void>) {
    if (working.current || social.provider) return
    working.current = true
    setPending(name)
    setError("")
    setNotice("")
    try {
      await action()
    } catch (cause) {
      if (!existing.recover(cause))
        setError(
          getErrorMessage(cause, "Unable to continue. Please try again."),
        )
    } finally {
      working.current = false
      setPending(null)
    }
  }

  return { existing, social, pending, run, notice, setNotice, error, setError }
}
