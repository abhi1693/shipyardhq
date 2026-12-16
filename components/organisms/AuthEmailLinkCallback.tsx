"use client"

import { useClerk, useSession } from "@clerk/nextjs"
import { useEffect, useRef, useState } from "react"
import { AuthCallbackStatus } from "@/components/molecules/AuthCallbackStatus"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { sanitizeRedirectUrl } from "@/lib/auth/redirect"
import { MEMBER_OVERVIEW_PATH } from "@/lib/routes"

export function AuthEmailLinkCallback() {
  const clerk = useClerk()
  const { isLoaded } = useSession()
  const started = useRef(false)
  const [message, setMessage] = useState<string>()
  useEffect(() => {
    if (!isLoaded || clerk.status === "error" || started.current) return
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
      <AuthCallbackStatus
        label="Checking your sign-in link…"
        login="/login"
        message={message}
      />
    </AuthViewShell>
  )
}
