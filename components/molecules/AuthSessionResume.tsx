"use client"

import { SkeletonLine, SkeletonRegion } from "@/components/atoms/skeleton"
import { useSignOut } from "@/hooks/useSignOut"
import { AuthActionButton } from "@/components/molecules/AuthActionButton"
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
  const { signOut, pending, error } = useSignOut()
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
          <Button type="button" onClick={retry} disabled={pending}>
            Continue to Shipyard
          </Button>
          <AuthActionButton
            pending={pending}
            onClick={() => void signOut(window.location.href)}
          >
            Sign out and start over
          </AuthActionButton>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </AuthViewShell>
  )
}
