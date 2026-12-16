"use client"

import { Skeleton, SkeletonRegion } from "@/components/atoms/skeleton"
import { AuthFieldSkeleton } from "@/components/molecules/AuthLoadingFields"
import { AuthLoadError } from "@/components/molecules/AuthLoadError"
import { useClerk, useReverification, useSession } from "@clerk/nextjs"
import { useState } from "react"
import { useSignOut } from "@/hooks/useSignOut"
import { AuthActionButton } from "@/components/molecules/AuthActionButton"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { AuthPasswordField } from "@/components/molecules/AuthPasswordField"
import { AccountVerificationDialog } from "@/components/organisms/AccountVerificationDialog"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { useAccountVerification } from "@/hooks/useAccountVerification"
import { getErrorMessage } from "@/lib/auth/form-error"
import { authNavigation } from "@/lib/auth/navigation"
import { MEMBER_OVERVIEW_PATH } from "@/lib/routes"

export function AuthSessionTaskPanel({
  redirectUrl,
}: {
  redirectUrl?: string
}) {
  const clerk = useClerk()
  const logout = useSignOut()
  const { session, isLoaded } = useSession()
  const verification = useAccountVerification()
  const [secret, setSecret] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const changePassword = useReverification(
    (password: string) =>
      session?.user.updatePassword({ newPassword: password }),
    verification.options,
  )
  const enroll = useReverification(
    () => session?.user.createTOTP(),
    verification.options,
  )
  const task = session?.currentTask?.key
  async function finish() {
    await clerk.setActive({
      session,
      navigate: authNavigation(redirectUrl ?? MEMBER_OVERVIEW_PATH),
    })
  }
  return (
    <AuthViewShell
      mode="login"
      title={
        task === "reset-password" ? "Set a new password" : "Verify your account"
      }
      description={
        task === "reset-password"
          ? "Choose a new password to finish signing in."
          : "Complete the required security step to continue."
      }
    >
      <form
        className="access-form"
        onSubmit={async (event) => {
          event.preventDefault()
          if (!session || busy || logout.pending) return
          const data = new FormData(event.currentTarget)
          setBusy(true)
          setError("")
          try {
            if (task === "reset-password") {
              await changePassword(String(data.get("password")))
              await finish()
            } else if (task === "setup-mfa") {
              if (!secret) {
                const enrollment = await enroll()
                if (!enrollment?.secret)
                  throw new Error(
                    "Authenticator setup couldn’t start. Try again.",
                  )
                setSecret(enrollment.secret)
              } else {
                await session.user.verifyTOTP({
                  code: String(data.get("code")).trim(),
                })
                setSecret("")
                await finish()
              }
            }
          } catch (cause) {
            setError(
              getErrorMessage(
                cause,
                "Unable to verify your account. Please try again.",
              ),
            )
          } finally {
            setBusy(false)
          }
        }}
      >
        <div className="access-form min-h-[123px] content-start">
          {clerk.status === "error" ? (
            <AuthLoadError message="Account verification couldn’t load." />
          ) : (
            !isLoaded && (
              <SkeletonRegion
                label="Loading your account…"
                className="access-form"
              >
                <AuthFieldSkeleton />
                <Skeleton className="h-[42px]" tone="brand" />
              </SkeletonRegion>
            )
          )}
          {task === "reset-password" && (
            <AuthPasswordField newPassword label="New password" />
          )}
          {task === "setup-mfa" &&
            (secret ? (
              <>
                <p className="access-message">
                  Enter this setup key in your authenticator app.
                </p>
                <code className="break-all select-all">{secret}</code>
                <label className="access-label">
                  Authenticator code
                  <Input
                    name="code"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    className="access-field"
                    required
                  />
                </label>
              </>
            ) : (
              <p className="access-message">
                Connect an authenticator app to generate a code for future
                sign-ins.
              </p>
            ))}
          {task === "reset-password" || task === "setup-mfa" ? (
            <Button
              pending={busy}
              disabled={logout.pending}
              pendingLabel="Please wait…"
              className="access-primary"
              type="submit"
            >
              {task === "reset-password"
                ? "Save new password"
                : secret
                  ? "Verify code"
                  : "Set up authenticator"}
            </Button>
          ) : (
            isLoaded && (
              <p role="status">
                Return to sign in to continue with your account.
              </p>
            )
          )}
        </div>
        <AuthActionButton
          disabled={busy || !isLoaded}
          pending={logout.pending}
          onClick={() => void logout.signOut("/login")}
        >
          Return to sign in
        </AuthActionButton>
        {(logout.error || error) && (
          <p role="alert" className="access-message">
            {logout.error || error}
          </p>
        )}
      </form>
      {verification.request && (
        <AccountVerificationDialog
          request={verification.request}
          onClose={verification.close}
        />
      )}
    </AuthViewShell>
  )
}
