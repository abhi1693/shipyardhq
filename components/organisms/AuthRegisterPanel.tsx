"use client"

import { SkeletonRegion } from "@/components/atoms/skeleton"
import { AuthLoadingFields } from "@/components/molecules/AuthLoadingFields"
import { ClerkFailed, useSignUp } from "@clerk/nextjs"
import Link from "next/link"
import { useRef, useState, type SubmitEvent } from "react"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { AuthPasswordField } from "@/components/molecules/AuthPasswordField"
import { AuthProviderButtons } from "@/components/molecules/AuthProviderButtons"
import { useClerkSettings } from "@/hooks/useOAuthProviders"
import { measureRegistration } from "@/lib/analytics/openaiPixel"
import { AuthSessionResume } from "@/components/molecules/AuthSessionResume"
import { useExistingSession } from "@/hooks/useExistingSession"
import { useSocialSignIn } from "@/hooks/useSocialSignIn"
import { authNavigation } from "@/lib/auth/navigation"
import { getErrorMessage } from "@/lib/auth/form-error"
import {
  LEGAL_TERMS_PATH,
  LEGAL_PRIVACY_PATH,
  MEMBER_OVERVIEW_PATH,
} from "@/lib/routes"

const details = [
  {
    field: "first_name",
    name: "firstName",
    label: "First name",
    autoComplete: "given-name",
  },
  {
    field: "last_name",
    name: "lastName",
    label: "Last name",
    autoComplete: "family-name",
  },
  {
    field: "email_address",
    name: "emailAddress",
    label: "Email address",
    type: "email",
    autoComplete: "email",
  },
  {
    field: "username",
    name: "username",
    label: "Username",
    autoComplete: "username",
  },
  {
    field: "phone_number",
    name: "phoneNumber",
    label: "Phone number",
    type: "tel",
    autoComplete: "tel",
  },
] as const
function DetailInput({
  detail,
  required,
  minLength,
  maxLength,
}: {
  detail: (typeof details)[number]
  required: boolean
  minLength?: number
  maxLength?: number
}) {
  return (
    <label className="access-label">
      <span>
        {detail.label}
        {!required && <span className="access-optional"> (optional)</span>}
      </span>
      <Input
        className="access-field"
        name={detail.name}
        type={"type" in detail ? detail.type : "text"}
        autoComplete={detail.autoComplete}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        autoCapitalize={detail.field === "username" ? "none" : undefined}
        placeholder={
          detail.field === "phone_number" ? "Include country code" : undefined
        }
      />
    </label>
  )
}

export default function AuthRegisterPanel({
  redirectUrl,
}: {
  redirectUrl?: string
}) {
  const { loaded, settings } = useClerkSettings()
  const attributes = settings?.attributes
  const { signUp } = useSignUp()
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const working = useRef(false)
  const continuing = !!signUp.id && signUp.status === "missing_requirements"
  const missing = signUp.missingFields ?? []
  const needsDetails = continuing && missing.length > 0
  const channel =
    !needsDetails && continuing
      ? signUp.unverifiedFields.includes("email_address")
        ? "email"
        : signUp.unverifiedFields.includes("phone_number")
          ? "phone"
          : null
      : null
  const fields = details.filter(({ field }) =>
    continuing ? missing.includes(field) : attributes?.[field]?.enabled,
  )
  const nameFields = fields.filter(
    ({ field }) => field === "first_name" || field === "last_name",
  )
  const identifiers = fields.filter(
    ({ field }) => field !== "first_name" && field !== "last_name",
  )
  const showPassword = continuing
    ? missing.includes("password")
    : attributes?.password?.enabled
  const needsConsent =
    missing.includes("legal_accepted") ||
    (!continuing && !!settings?.signUp?.legal_consent_enabled)
  const [accepted, setAccepted] = useState(false)
  function renderField(detail: (typeof details)[number]) {
    const limits =
      detail.field === "username" ? settings?.usernameSettings : undefined
    return (
      <DetailInput
        key={detail.name}
        detail={detail}
        required={continuing || !!attributes?.[detail.field]?.required}
        minLength={limits?.min_length || undefined}
        maxLength={limits?.max_length || undefined}
      />
    )
  }
  const destination = redirectUrl ?? MEMBER_OVERVIEW_PATH
  const existing = useExistingSession(destination)
  const social = useSocialSignIn(destination, existing.recover)
  const busy = pending || !!social.provider || !loaded || !attributes

  async function run(action: () => Promise<void>) {
    if (working.current || social.provider) return
    working.current = true
    setPending(true)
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
      setPending(false)
    }
  }
  async function sendCode(method: "email" | "phone") {
    const result =
      method === "email"
        ? await signUp.verifications.sendEmailCode()
        : await signUp.verifications.sendPhoneCode()
    if (result.error) throw result.error
  }
  async function advance() {
    if (signUp.status === "complete") {
      const result = await signUp.finalize({
        navigate: (context) => {
          measureRegistration()
          return authNavigation(destination)(context)
        },
      })
      if (result.error) throw result.error
    } else if (!signUp.missingFields.length) {
      if (signUp.unverifiedFields.includes("email_address"))
        await sendCode("email")
      else if (signUp.unverifiedFields.includes("phone_number"))
        await sendCode("phone")
      else throw new Error("Registration could not finish. Please try again.")
    }
  }
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void run(async () => {
      if (channel) {
        const params = { code: String(data.get("code") ?? "").trim() }
        const result =
          channel === "email"
            ? await signUp.verifications.verifyEmailCode(params)
            : await signUp.verifications.verifyPhoneCode(params)
        if (result.error) throw result.error
      } else if (signUp.status !== "complete") {
        const values = Object.fromEntries(
          fields.flatMap(({ name }) => {
            const value = String(data.get(name) ?? "").trim()
            return value ? [[name, value]] : []
          }),
        )
        const password = data.get("password")
        const params = {
          ...values,
          ...(password && { password: String(password) }),
          legalAccepted: !needsConsent || accepted,
        }
        const result = continuing
          ? await signUp.update(params)
          : await signUp.create(params)
        if (result.error) throw result.error
      }
      await advance()
    })
  }
  const completed = signUp.status === "complete"
  if (existing.state !== "idle")
    return (
      <AuthSessionResume
        mode="register"
        blocked={existing.state === "blocked"}
        retry={existing.retry}
      />
    )
  return (
    <AuthViewShell
      mode="register"
      redirectUrl={redirectUrl}
      title={
        channel === "phone"
          ? "Verify your phone"
          : needsDetails
            ? "Finish creating your account"
            : completed
              ? "Finish registration"
              : undefined
      }
      description={
        channel === "phone"
          ? `Enter the code sent to ${signUp.phoneNumber}.`
          : needsDetails
            ? "Add the details required for your account."
            : completed
              ? "Your account is ready to open."
              : undefined
      }
      verificationEmail={
        channel === "email" ? (signUp.emailAddress ?? "") : undefined
      }
    >
      <div
        className="access-card"
        data-registration={!continuing && !completed ? "start" : undefined}
      >
        {!continuing && !completed && (
          <AuthProviderButtons
            disabled={busy || (needsConsent && !accepted)}
            social={social}
          />
        )}
        {!attributes &&
          (loaded ? (
            <p className="access-message" role="alert">
              Registration settings couldn’t load. Refresh to try again.
            </p>
          ) : (
            <SkeletonRegion label="Loading registration…">
              <AuthLoadingFields register />
            </SkeletonRegion>
          ))}
        <form
          hidden={!attributes}
          key={channel ?? (continuing ? "details" : "register")}
          className="access-form"
          onSubmit={submit}
          aria-busy={pending}
        >
          {channel ? (
            <label className="access-label">
              Verification code
              <Input
                name="code"
                autoComplete="one-time-code"
                inputMode="numeric"
                className="access-field"
                required
              />
            </label>
          ) : (
            !completed && (
              <>
                {nameFields.length === 2 ? (
                  <div className="access-names">
                    {nameFields.map(renderField)}
                  </div>
                ) : (
                  nameFields.map(renderField)
                )}
                {identifiers.map(renderField)}
                {showPassword && (
                  <AuthPasswordField
                    newPassword
                    required={continuing || !!attributes?.password?.required}
                  />
                )}
                <div id="clerk-captcha" />
                <div className="access-consent">
                  {needsConsent ? (
                    <label>
                      <input
                        type="checkbox"
                        required
                        checked={accepted}
                        onChange={(event) => setAccepted(event.target.checked)}
                      />{" "}
                      I agree to the{" "}
                    </label>
                  ) : (
                    "By continuing, you agree to our "
                  )}
                  <Link prefetch={false} href={LEGAL_TERMS_PATH}>
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link prefetch={false} href={LEGAL_PRIVACY_PATH}>
                    Privacy Policy
                  </Link>
                  .
                </div>
              </>
            )
          )}
          {error && (
            <p className="access-message" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="access-message" role="status">
              {notice}
            </p>
          )}
          <Button
            type="submit"
            className="access-primary"
            disabled={busy}
            pending={pending}
          >
            {pending
              ? "Please wait…"
              : channel
                ? `Verify ${channel}`
                : continuing || completed
                  ? "Continue"
                  : "Create account"}
          </Button>
          {continuing && (
            <div className="access-actions">
              <button
                type="button"
                className="access-action"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    const result = await signUp.reset()
                    if (result.error) throw result.error
                  })
                }
              >
                Start again
              </button>
              {channel && (
                <button
                  type="button"
                  className="access-action"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await sendCode(channel)
                      setNotice("A new code was sent.")
                    })
                  }
                >
                  Resend code
                </button>
              )}
            </div>
          )}
        </form>
        <ClerkFailed>
          <p role="alert" className="access-message">
            Registration couldn’t load. Refresh the page to try again.
          </p>
        </ClerkFailed>
      </div>
    </AuthViewShell>
  )
}
