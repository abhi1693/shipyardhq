"use client"

import { SkeletonLine, SkeletonRegion } from "@/components/atoms/skeleton"
import { useClerk } from "@clerk/nextjs"
import { useState } from "react"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { Button } from "@/components/atoms/button"

export function AuthSessionResume({
  mode,
  blocked,
  retry,
}: {
  mode: "login" | "register"
  blocked: boolean
  retry: () => Promise<void>
}) {
  const clerk = useClerk()
  const [error, setError] = useState(false)
  return (
    <AuthViewShell
      mode={mode}
      title="Continue to Shipyard"
      description={
        blocked
          ? "We couldn’t restore your session."
          : "You’re already signed in."
      }
    >
      {!blocked ? (
        <SkeletonRegion label="Restoring your session…">
          <SkeletonLine className="w-48 max-w-full" />
        </SkeletonRegion>
      ) : (
        <div className="access-form">
          <p role="alert">Allow cookies for this site and try again.</p>
          <Button type="button" onClick={retry}>
            Continue to Shipyard
          </Button>
          <button
            type="button"
            className="access-action"
            onClick={async () => {
              try {
                await clerk.signOut({ redirectUrl: window.location.href })
              } catch {
                setError(true)
              }
            }}
          >
            Sign out and start over
          </button>
          {error && (
            <p role="alert">
              Couldn’t sign out. Reload this page and try again.
            </p>
          )}
        </div>
      )}
    </AuthViewShell>
  )
}
