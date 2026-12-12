"use client"

import { ClerkFailed, useClerk, useSession } from "@clerk/nextjs"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { sanitizeRedirectUrl } from "@/lib/auth/redirect"
import { MEMBER_OVERVIEW_PATH } from "@/lib/routes"

export function AuthEmailLinkCallback() {
  const clerk = useClerk()
  const { isLoaded } = useSession()
  const started = useRef(false)
  const [message, setMessage] = useState("Checking your sign-in link…")
  useEffect(() => {
    if (!isLoaded || started.current) return
    started.current = true
    const destination =
      sanitizeRedirectUrl(
        new URLSearchParams(window.location.search).get("redirect_url") ??
          undefined,
        window.location.host,
      ) ?? MEMBER_OVERVIEW_PATH
    void clerk
      .handleEmailLinkVerification({
        redirectUrlComplete: destination,
        redirectUrl:
          "/login?" + new URLSearchParams({ redirect_url: destination }),
        onVerifiedOnOtherDevice: () =>
          setMessage(
            "Your link was verified. Return to the browser where you started sign-in.",
          ),
      })
      .catch(() =>
        setMessage(
          "This link could not be verified. Request another sign-in link in the same browser.",
        ),
      )
  }, [isLoaded, clerk])
  return (
    <AuthViewShell
      mode="login"
      title="Verify sign-in link"
      description="Email verification"
    >
      <p className="access-message" role="status">
        {message}
      </p>
      <ClerkFailed>
        <p role="alert">
          Verification couldn’t load. Refresh the page to try again.
        </p>
      </ClerkFailed>
      <Link className="access-action" href="/login">
        Return to sign in
      </Link>
    </AuthViewShell>
  )
}
