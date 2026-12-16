"use client"

import { Skeleton, SkeletonRegion } from "@/components/atoms/skeleton"
import { useSession } from "@clerk/nextjs"
import type {
  SessionVerificationResource,
  SessionVerificationFirstFactor,
  SessionVerificationSecondFactor,
} from "@clerk/nextjs/types"
import { useEffect, useEffectEvent, useRef, useState } from "react"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog"
import { Input } from "@/components/atoms/input"
import { challengeLabels, isChallengeMethod } from "@/lib/auth/challenge-method"
import { getErrorMessage } from "@/lib/auth/form-error"

import type { AccountVerificationRequest } from "@/hooks/useAccountVerification"
type Factor = SessionVerificationFirstFactor | SessionVerificationSecondFactor

export function AccountVerificationDialog({
  request,
  onClose,
}: {
  request: AccountVerificationRequest
  onClose: () => void
}) {
  const { session } = useSession()
  const [verification, setVerification] =
    useState<SessionVerificationResource | null>(null)
  const [factor, setFactor] = useState<Factor | null>(null)
  const [value, setValue] = useState("")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [running, setRunning] = useState<number | "verify" | "resend" | null>(
    null,
  )
  const busy = running !== null
  const working = useRef(false)
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  function receive(result: SessionVerificationResource) {
    if (!active.current) return
    if (result.status === "complete") {
      active.current = false
      request.complete()
      onClose()
      return
    }
    setVerification(result)
    setFactor(null)
    setValue("")
  }
  async function run(
    key: NonNullable<typeof running>,
    action: () => Promise<void>,
  ) {
    if (working.current || !session) return
    working.current = true
    setRunning(key)
    setError("")
    setNotice("")
    try {
      await action()
    } catch (cause) {
      if (active.current)
        setError(
          getErrorMessage(cause, "Verification failed. Please try again."),
        )
    } finally {
      working.current = false
      if (active.current) setRunning(null)
    }
  }
  const initial = useRef<Promise<SessionVerificationResource> | null>(null)
  const acceptInitial = useEffectEvent(receive)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!session) return
    let mounted = true
    initial.current ??= session.startVerification({
      level: request.level ?? "first_factor",
    })
    initial.current
      .then((result) => {
        if (mounted) acceptInitial(result)
      })
      .catch((cause) => {
        if (mounted)
          setError(
            getErrorMessage(cause, "Verification couldn’t start. Try again."),
          )
      })
    return () => {
      mounted = false
    }
  }, [session, request.level, attempt])
  const second = verification?.status === "needs_second_factor"
  const factors =
    (second
      ? verification?.supportedSecondFactors
      : verification?.supportedFirstFactors
    )?.filter((f) => isChallengeMethod(f.strategy)) ?? []
  async function select(method: Factor) {
    if (!session) return
    if (method.strategy === "passkey") {
      receive(
        await session.verifyWithPasskey({
          level: second ? "second_factor" : "first_factor",
        }),
      )
      return
    }
    if (method.strategy === "email_code")
      await session.prepareFirstFactorVerification({
        strategy: "email_code",
        emailAddressId: method.emailAddressId,
      })
    if (method.strategy === "phone_code") {
      const params = {
        strategy: method.strategy,
        phoneNumberId: method.phoneNumberId,
      }
      if (second) await session.prepareSecondFactorVerification(params)
      else await session.prepareFirstFactorVerification(params)
    }
    setFactor(method)
    setValue("")
    if (method.strategy === "email_code" || method.strategy === "phone_code")
      setNotice(`Code sent to ${method.safeIdentifier}.`)
  }
  async function verify() {
    if (!session || !factor) return
    const { strategy } = factor
    const code = value.trim()
    if (strategy === "password")
      receive(
        await session.attemptFirstFactorVerification({
          strategy,
          password: value,
        }),
      )
    else if (strategy === "email_code")
      receive(await session.attemptFirstFactorVerification({ strategy, code }))
    else if (strategy === "phone_code")
      receive(
        await (second
          ? session.attemptSecondFactorVerification({ strategy, code })
          : session.attemptFirstFactorVerification({ strategy, code })),
      )
    else if (strategy === "backup_code" || strategy === "totp")
      receive(await session.attemptSecondFactorVerification({ strategy, code }))
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          active.current = false
          request.cancel()
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Verify your identity</DialogTitle>
          <DialogDescription>
            {second
              ? "Confirm your second factor to continue."
              : "Confirm it’s you before changing your account."}
          </DialogDescription>
        </DialogHeader>
        {!verification &&
          (error ? (
            <Button
              onClick={() => {
                initial.current = null
                setError("")
                setAttempt((n) => n + 1)
              }}
            >
              Try again
            </Button>
          ) : (
            <SkeletonRegion
              label="Loading verification methods…"
              className="grid gap-4"
            >
              <Skeleton className="h-10" tone="soft" />
              <Skeleton className="h-10" tone="soft" />
            </SkeletonRegion>
          ))}
        {verification &&
          !factor &&
          (factors.length ? (
            factors.map((method, index) => (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                key={index}
                pending={running === index}
                onClick={() => void run(index, () => select(method))}
              >
                {isChallengeMethod(method.strategy) &&
                  challengeLabels[method.strategy]}
                {"safeIdentifier" in method && ` · ${method.safeIdentifier}`}
              </Button>
            ))
          ) : (
            <p role="alert">
              No verification method is available. Contact support for help.
            </p>
          ))}
        {factor && (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              void run("verify", verify)
            }}
          >
            <label className="grid gap-1 text-sm font-medium">
              {factor.strategy === "password"
                ? "Password"
                : factor.strategy === "backup_code"
                  ? "Backup code"
                  : "Verification code"}
              <Input
                required
                autoFocus
                pattern={
                  factor.strategy === "email_code" ||
                  factor.strategy === "phone_code" ||
                  factor.strategy === "totp"
                    ? "[0-9]{6}"
                    : undefined
                }
                title={
                  factor.strategy.endsWith("_code") &&
                  factor.strategy !== "backup_code"
                    ? "Enter the 6-digit code"
                    : undefined
                }
                disabled={busy}
                type={factor.strategy === "password" ? "password" : "text"}
                autoComplete={
                  factor.strategy === "password"
                    ? "current-password"
                    : "one-time-code"
                }
                inputMode={
                  factor.strategy === "password" ||
                  factor.strategy === "backup_code"
                    ? "text"
                    : "numeric"
                }
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
            <Button
              type="submit"
              disabled={busy}
              pending={running === "verify"}
              pendingLabel="Verifying…"
            >
              Verify
            </Button>
            {(factor.strategy === "email_code" ||
              factor.strategy === "phone_code") && (
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                pending={running === "resend"}
                pendingLabel="Sending…"
                onClick={() => void run("resend", () => select(factor))}
              >
                Resend code
              </Button>
            )}
            {factors.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setFactor(null)
                  setValue("")
                  setError("")
                  setNotice("")
                }}
              >
                Use another method
              </Button>
            )}
          </form>
        )}
        {notice && (
          <p role="status" className="text-sm">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
