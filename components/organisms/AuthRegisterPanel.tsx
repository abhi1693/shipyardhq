"use client"

import { Input } from "@/components/atoms/input"
import { Button } from "@/components/atoms/button"
import { measureRegistration } from "@/lib/analytics/openaiPixel"
import Link from "next/link"
import { useClerk, useSignUp } from "@clerk/nextjs"
import type { OAuthStrategy } from "@clerk/nextjs/types"
import { IconBrandGithub, IconBrandX } from "@tabler/icons-react"
import type { SubmitEvent } from "react"
import { useState } from "react"

import AuthViewShell from "@/components/layout/AuthViewShell"
import { BRAND_NAME } from "@/lib/brand"
import {
  LEGAL_PRIVACY_PATH,
  LEGAL_TERMS_PATH,
  MEMBER_BASE_PATH,
} from "@/lib/routes"

interface AuthRegisterPanelProps {
  redirectUrl?: string
}

type ClerkWithConnectionSettings = ReturnType<typeof useClerk> & {
  __internal_environment?: {
    userSettings?: {
      socialProviderStrategies?: OAuthStrategy[]
    }
  }
}

type AuthErrorPayload = {
  errors?: Array<{
    longMessage?: string
    message?: string
  }>
  message?: string
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null) {
    const payload = error as AuthErrorPayload
    return (
      payload.errors?.[0]?.longMessage ??
      payload.errors?.[0]?.message ??
      payload.message ??
      fallback
    )
  }

  return fallback
}

const REQUIRED_FIELD_LABELS: Record<string, string> = {
  email_address: "email verification",
  first_name: "first name",
  last_name: "last name",
  legal_accepted: "terms acceptance",
  password: "password",
  username: "username",
}

const SIGN_UP_REDIRECT_FALLBACK_MS = 4000

function formatList(items: string[]) {
  if (items.length === 0) return ""
  if (items.length === 1) return items[0]!
  if (items.length === 2) return `${items[0]} and ${items[1]}`

  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`
}

function getIncompleteSignupMessage(fields: readonly string[] = []) {
  const labels = fields.map((field) => REQUIRED_FIELD_LABELS[field] ?? field)

  if (labels.length === 0) {
    return "Registration needs additional information before continuing."
  }

  return `Registration still needs ${formatList(labels)} before continuing.`
}

function getVerificationErrorMessage(error: unknown, missingFields: string[]) {
  const fallback = getIncompleteSignupMessage(missingFields)
  const message = getErrorMessage(error, fallback)

  if (/sign[\s-]?up.+not.+complete/i.test(message) && missingFields.length) {
    return fallback
  }

  return message
}

function normalizeProvider(provider: string) {
  return provider.replace(/^oauth_/, "").replace(/^custom_/, "")
}

function formatProviderName(provider: string) {
  return normalizeProvider(provider)
    .split(/[_-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function GoogleLogo() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-1.01.69-2.28 1.1-3.71 1.1-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.14c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.12H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.88l3.66-2.74z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.12l3.66 2.84c.87-2.6 3.3-4.53 6.14-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

function ProviderLogo({ strategy }: { strategy: OAuthStrategy }) {
  const provider = normalizeProvider(strategy)

  if (provider === "google") {
    return <GoogleLogo />
  }

  if (provider === "github") {
    return <IconBrandGithub className="h-5 w-5" aria-hidden />
  }

  if (provider === "x" || provider === "twitter") {
    return <IconBrandX className="h-5 w-5" aria-hidden />
  }

  return (
    <span className="flex h-5 w-5 items-center justify-center rounded bg-[#edf3ee] text-[11px] font-bold uppercase text-[#285e4e]">
      {provider.charAt(0)}
    </span>
  )
}

export default function AuthRegisterPanel({
  redirectUrl,
}: AuthRegisterPanelProps) {
  const finalRedirectUrl = redirectUrl ?? MEMBER_BASE_PATH
  const clerk = useClerk() as ClerkWithConnectionSettings
  const { signUp } = useSignUp()
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [verificationCode, setVerificationCode] = useState("")
  const [isVerifyingEmail, setIsVerifyingEmail] = useState(false)
  const [pendingStrategy, setPendingStrategy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const enabledOAuthStrategies =
    clerk.__internal_environment?.userSettings?.socialProviderStrategies ?? []
  const isBusy = pendingStrategy !== null

  async function completeSignUp() {
    if (signUp.status === "complete") measureRegistration()
    let redirected = false
    let fallbackTimer: number | null = null

    function redirectTo(url: string) {
      if (redirected) return
      redirected = true
      window.location.assign(url)
    }

    const fallbackRedirect = new Promise<{ error: null }>((resolve) => {
      fallbackTimer = window.setTimeout(() => {
        redirectTo(finalRedirectUrl)
        resolve({ error: null })
      }, SIGN_UP_REDIRECT_FALLBACK_MS)
    })

    const finalizeResult = await Promise.race([
      signUp.finalize({
        navigate: ({ decorateUrl }) => {
          redirectTo(decorateUrl(finalRedirectUrl))
        },
      }),
      fallbackRedirect,
    ])

    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer)
    }

    if (finalizeResult.error) {
      throw finalizeResult.error
    }

    if (!redirected) {
      redirectTo(finalRedirectUrl)
    }
  }

  async function handleOAuth(strategy: OAuthStrategy) {
    setPendingStrategy(strategy)
    setError(null)

    try {
      const { error: authError } = await signUp.sso({
        strategy,
        legalAccepted: true,
        redirectCallbackUrl: "/sso-callback",
        redirectUrl: finalRedirectUrl,
      })

      if (authError) {
        throw authError
      }
    } catch (authError) {
      setError(getErrorMessage(authError, "Unable to continue with provider"))
      setPendingStrategy(null)
    }
  }

  async function handleRegisterSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    setPendingStrategy("register")
    setError(null)

    try {
      const { error: passwordError } = await signUp.password({
        emailAddress: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        legalAccepted: true,
        password,
      })

      if (passwordError) {
        throw passwordError
      }

      if (signUp.status === "complete") {
        await completeSignUp()
        return
      }

      if (signUp.unverifiedFields.includes("email_address")) {
        const { error: verificationError } =
          await signUp.verifications.sendEmailCode()

        if (verificationError) {
          throw verificationError
        }

        setIsVerifyingEmail(true)
        return
      }

      setError(getIncompleteSignupMessage(signUp.missingFields))
    } catch (authError) {
      setError(getErrorMessage(authError, "Unable to create account"))
    } finally {
      setPendingStrategy(null)
    }
  }

  async function handleVerificationSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    setPendingStrategy("verify")
    setError(null)

    try {
      const { error: verificationError } =
        await signUp.verifications.verifyEmailCode({
          code: verificationCode.trim(),
        })

      if (verificationError) {
        throw verificationError
      }

      await completeSignUp()
    } catch (authError) {
      setError(
        getVerificationErrorMessage(authError, signUp.missingFields ?? []),
      )
    } finally {
      setPendingStrategy(null)
    }
  }

  async function handleResendCode() {
    setPendingStrategy("resend")
    setError(null)

    try {
      const { error: verificationError } =
        await signUp.verifications.sendEmailCode()

      if (verificationError) {
        throw verificationError
      }
    } catch (authError) {
      setError(getErrorMessage(authError, "Unable to send a new code"))
    } finally {
      setPendingStrategy(null)
    }
  }

  return (
    <AuthViewShell>
      <header className="access-heading">
        <h1>
          {isVerifyingEmail ? "Verify your email" : "Create your account"}
        </h1>
        <p>
          {isVerifyingEmail
            ? `Enter the code sent to ${email.trim()}.`
            : "Publish a listing and manage your launches on Shipyard."}
        </p>
      </header>
      <div className="access-card">
        {!isVerifyingEmail && enabledOAuthStrategies.length ? (
          <div className="space-y-3">
            {enabledOAuthStrategies.map((strategy) => (
              <Button
                variant="ghost"
                size={null}
                key={strategy}
                type="button"
                disabled={isBusy}
                onClick={() => handleOAuth(strategy)}
                className="access-provider"
              >
                <ProviderLogo strategy={strategy} />
                Continue with {formatProviderName(strategy)}
              </Button>
            ))}
          </div>
        ) : null}

        {!isVerifyingEmail && enabledOAuthStrategies.length ? (
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[#d6e1db]" />
            </div>
            <div className="relative flex justify-center text-[11px] font-medium uppercase">
              <span className="bg-white px-4 text-[#526863]">Or use email</span>
            </div>
          </div>
        ) : null}

        {isVerifyingEmail ? (
          <form className="space-y-5" onSubmit={handleVerificationSubmit}>
            <label className="access-label">
              <span>Verification code</span>
              <Input
                autoComplete="one-time-code"
                value={verificationCode}
                onChange={(event) => setVerificationCode(event.target.value)}
                inputMode="numeric"
                required
                className="access-field"
              />
            </label>

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            ) : null}

            <Button
              variant="ghost"
              size={null}
              type="submit"
              disabled={isBusy}
              className="access-primary"
            >
              {pendingStrategy === "verify" ? "Verifying..." : "Verify email"}
            </Button>
            <Button
              variant="ghost"
              size={null}
              type="button"
              disabled={isBusy}
              onClick={handleResendCode}
              className="w-full text-center text-sm font-semibold text-[#285e4e] transition-colors hover:text-[#1f4a3d] disabled:pointer-events-none disabled:opacity-60"
            >
              {pendingStrategy === "resend" ? "Sending..." : "Resend code"}
            </Button>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={handleRegisterSubmit}>
            <div className="access-names">
              <label className="access-label">
                <span>First name</span>
                <Input
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  required
                  className="access-field"
                  placeholder="John"
                />
              </label>
              <label className="access-label">
                <span>Last name</span>
                <Input
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  required
                  className="access-field"
                  placeholder="Doe"
                />
              </label>
            </div>

            <label className="access-label">
              <span>Email address</span>
              <Input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="access-field"
                placeholder="john@example.com"
              />
            </label>

            <label className="access-label">
              <span>Password</span>
              <Input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                className="access-field"
                placeholder="••••••••"
              />
            </label>

            <div id="clerk-captcha" />

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            ) : null}

            <Button
              variant="ghost"
              size={null}
              type="submit"
              disabled={isBusy}
              className="access-primary"
            >
              {pendingStrategy === "register"
                ? "Creating account..."
                : "Create account"}
            </Button>
          </form>
        )}

        <footer className="mt-6 border-t border-[#d6e1db] pt-6 text-center">
          <p className="text-sm leading-5 text-[#475f65]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#285e4e] transition-colors hover:text-[#1f4a3d] hover:underline"
            >
              Log in
            </Link>
          </p>
        </footer>
      </div>

      <p className="access-fineprint">
        By continuing, you agree to {BRAND_NAME}&apos;s{" "}
        <Link
          href={LEGAL_TERMS_PATH}
          className="underline underline-offset-2 hover:text-[#192f36]"
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          href={LEGAL_PRIVACY_PATH}
          className="underline underline-offset-2 hover:text-[#192f36]"
        >
          Privacy Policy
        </Link>
        .
      </p>
    </AuthViewShell>
  )
}
