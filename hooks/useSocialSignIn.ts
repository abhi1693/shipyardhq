"use client"

import { useClerk } from "@clerk/nextjs"
import type { OAuthStrategy } from "@clerk/nextjs/types"
import { useEffect, useRef, useState } from "react"

import { getErrorMessage } from "@/lib/auth/form-error"
import { ssoCallbackUrl } from "@/lib/auth/navigation"

type Attempt = { strategy: OAuthStrategy; href?: string }

export function useSocialSignIn(
  destination: string,
  recover: (cause: unknown) => boolean,
) {
  const clerk = useClerk()
  const [pending, setPending] = useState<Attempt | null>(null)
  const [error, setError] = useState("")
  const [continuation, setContinuation] = useState<{
    strategy: OAuthStrategy
    href: string
  } | null>(null)
  const active = useRef<Attempt | null>(null)

  // A browser can cancel the navigation even after Clerk has prepared OAuth.
  useEffect(() => {
    if (!pending) return
    const timer = window.setTimeout(
      () => {
        if (active.current !== pending) return
        if (pending.href)
          setContinuation({ strategy: pending.strategy, href: pending.href })
        else
          setError(
            window.isSecureContext === false
              ? "This HTTP address can’t store sign-in cookies. Open Shipyard over HTTPS or localhost."
              : "Sign-in timed out. Please try again.",
          )
        active.current = null
        setPending(null)
      },
      pending.href ? 3000 : 15000,
    )
    return () => window.clearTimeout(timer)
  }, [pending])

  useEffect(() => {
    // Next can retain a hidden auth page, and browsers can restore it after OAuth.
    function clear() {
      active.current = null
      setContinuation(null)
      setPending(null)
      setError("")
    }
    function restored(event: PageTransitionEvent) {
      if (event.persisted) clear()
    }
    window.addEventListener("pageshow", restored)
    return () => {
      window.removeEventListener("pageshow", restored)
      clear()
    }
  }, [])

  async function start(strategy: OAuthStrategy) {
    if (active.current !== null) return
    const attempt = { strategy }
    active.current = attempt
    setPending(attempt)
    setContinuation(null)
    setError("")
    try {
      // Clerk transfers new identities to registration on the callback.
      const signIn = clerk.client?.signIn
      if (!signIn)
        throw new Error("Sign-in is still loading. Please try again.")
      const previous =
        signIn.firstFactorVerification?.externalVerificationRedirectURL?.href
      const result = await signIn.create({
        strategy,
        redirectUrl: new URL(
          ssoCallbackUrl(destination),
          window.location.origin,
        ).href,
        actionCompleteRedirectUrl: new URL(destination, window.location.origin)
          .href,
      })
      if (active.current !== attempt) return
      const verification = result.firstFactorVerification
      const url = verification?.externalVerificationRedirectURL
      if (
        verification?.strategy !== strategy ||
        verification.status !== "unverified" ||
        url?.protocol !== "https:" ||
        url.href === previous
      ) {
        throw (
          verification?.error ??
          new Error("Couldn’t open the provider. Please try again.")
        )
      }
      window.location.assign(url.href)
      const redirect = { strategy, href: url.href }
      active.current = redirect
      setPending(redirect)
    } catch (cause) {
      if (active.current !== attempt) return
      if (!recover(cause))
        setError(
          getErrorMessage(
            cause,
            "Couldn’t open the provider. Please try again.",
          ),
        )
      active.current = null
      setPending(null)
    }
  }

  return { provider: pending?.strategy, error, start, continuation }
}
