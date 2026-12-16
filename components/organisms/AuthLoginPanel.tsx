"use client"

import { useSignIn } from "@clerk/nextjs"
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type SubmitEvent,
} from "react"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { AuthLoadError } from "@/components/molecules/AuthLoadError"
import { AuthPasswordField } from "@/components/molecules/AuthPasswordField"
import { useClerkSettings } from "@/hooks/useOAuthProviders"
import { AuthProviderButtons } from "@/components/molecules/AuthProviderButtons"
import {
  challengeLabels,
  isChallengeMethod,
  type ChallengeMethod,
} from "@/lib/auth/challenge-method"
import { getErrorMessage } from "@/lib/auth/form-error"
import { AuthSessionResume } from "@/components/molecules/AuthSessionResume"
import { useExistingSession } from "@/hooks/useExistingSession"
import { useSocialSignIn } from "@/hooks/useSocialSignIn"
import { authNavigation } from "@/lib/auth/navigation"
import { MEMBER_OVERVIEW_PATH } from "@/lib/routes"

type Step =
  | "login"
  | "methods"
  | "requestReset"
  | "requestLink"
  | "linkSent"
  | "requestPhone"
  | "phoneCode"
  | "requestCode"
  | "emailCode"
  | "resetCode"
  | "newPassword"
  | "chooseFactor"
  | "factor"
const headings: Record<Exclude<Step, "login">, string> = {
  requestLink: "Sign in with an email link",
  linkSent: "Check your email",
  methods: "Other ways to sign in",
  requestReset: "Reset your password",
  requestCode: "Sign in with a code",
  requestPhone: "Sign in by text message",
  phoneCode: "Check your phone",
  emailCode: "Check your email",
  resetCode: "Check your email",
  newPassword: "Set a new password",
  chooseFactor: "Verify your identity",
  factor: "Verify your identity",
}

const submitLabels = {
  login: "Sign in",
  requestReset: "Send code",
  requestPhone: "Send code",
  phoneCode: "Verify code",
  requestCode: "Send code",
  requestLink: "Send sign-in link",
  linkSent: "Send another link",
  newPassword: "Save new password",
  resetCode: "Verify code",
  emailCode: "Verify code",
  factor: "Verify code",
} as const

function check(result: { error: unknown }) {
  if (result.error) throw result.error
}

function FactorOptions({
  methods,
  disabled,
  onChoose,
}: {
  methods: ChallengeMethod[]
  disabled: boolean
  onChoose: (method: ChallengeMethod) => void
}) {
  return methods.map((method) => (
    <Button
      key={method}
      type="button"
      variant="outline"
      className="access-provider"
      disabled={disabled}
      onClick={() => onChoose(method)}
    >
      {challengeLabels[method]}
    </Button>
  ))
}

const emailOptions = [
  { strategy: "email_code", step: "requestCode", label: "Use an email code" },
  {
    strategy: "email_link",
    step: "requestLink",
    label: "Email me a sign-in link",
  },
] as const

export default function AuthLoginPanel({
  redirectUrl,
}: {
  redirectUrl?: string
}) {
  const { signIn } = useSignIn()
  const { loaded, failed, settings } = useClerkSettings()
  const attributes = settings?.attributes
  const emailSettings = attributes?.email_address
  const phoneSettings = attributes?.phone_number
  const identifiers = [
    {
      label: "Email address",
      type: "email",
      enabled: emailSettings?.enabled && emailSettings.used_for_first_factor,
    },
    {
      label: "Username",
      type: "text",
      enabled:
        attributes?.username?.enabled &&
        attributes.username.used_for_first_factor,
    },
    {
      label: "Phone number",
      type: "tel",
      enabled: phoneSettings?.enabled && phoneSettings.used_for_first_factor,
    },
  ].filter((item) => item.enabled)
  const passwordLogin =
    !loaded || (!!attributes?.password?.enabled && identifiers.length > 0)
  const identifierLabel = identifiers.length
    ? new Intl.ListFormat("en", { type: "disjunction" }).format(
        identifiers.map(({ label }, index) =>
          index ? label.toLowerCase() : label,
        ),
      )
    : "Email address"
  const options = [
    ...emailOptions.filter(
      ({ strategy }) =>
        emailSettings?.enabled &&
        emailSettings.used_for_first_factor &&
        emailSettings.first_factors?.includes(strategy),
    ),
    ...(phoneSettings?.enabled &&
    phoneSettings.used_for_first_factor &&
    phoneSettings.first_factors?.includes("phone_code")
      ? [
          {
            strategy: "phone_code",
            step: "requestPhone",
            label: "Use a text message code",
          } as const,
        ]
      : []),
  ]
  const alternative =
    options.length > 1
      ? { step: "methods" as const, label: "Other sign-in options" }
      : options[0]
  const [localStep, setStep] = useState<Step>("login")
  const [identifier, setIdentifier] = useState("")
  const [code, setCode] = useState("")
  const [factor, setFactor] = useState<ChallengeMethod | null>(null)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const working = useRef(false)
  const resetIssued = useRef(false)
  const [linkVersion, setLinkVersion] = useState(0)
  const destination = redirectUrl ?? MEMBER_OVERVIEW_PATH
  const requiresFactor =
    signIn.status === "needs_second_factor" ||
    signIn.status === "needs_client_trust"
  const firstFactor =
    signIn.status === "needs_first_factor"
      ? signIn.firstFactorVerification?.strategy
      : null
  const resumedStep =
    firstFactor === "reset_password_email_code"
      ? "resetCode"
      : firstFactor === "phone_code"
        ? "phoneCode"
        : firstFactor === "email_code"
          ? "emailCode"
          : firstFactor === "email_link"
            ? "linkSent"
            : "login"
  const address = identifier || signIn.identifier || ""
  const step: Step =
    signIn.status === "needs_new_password"
      ? "newPassword"
      : requiresFactor
        ? factor
          ? "factor"
          : "chooseFactor"
        : localStep === "login"
          ? resumedStep
          : localStep
  const methods = Array.from(
    new Set(
      signIn.supportedSecondFactors?.flatMap(({ strategy }) =>
        isChallengeMethod(strategy) ? [strategy] : [],
      ),
    ),
  )
  const existing = useExistingSession(destination)
  const social = useSocialSignIn(destination, existing.recover)
  const busy = pending || !!social.provider || !loaded
  const identifierEntry =
    (step === "login" && passwordLogin) ||
    step === "requestPhone" ||
    step === "requestCode" ||
    step === "requestReset" ||
    step === "requestLink"
  const codeEntry =
    step === "factor" ||
    step === "resetCode" ||
    step === "emailCode" ||
    step === "phoneCode"
  const resetHint =
    "If an account uses that email, check your inbox for a password reset code."

  function changeStep(next: Step) {
    setCode("")
    setError("")
    setNotice("")
    setFactor(null)
    if (next === "requestPhone" && !identifier.startsWith("+"))
      setIdentifier("")
    if (
      (next === "requestCode" ||
        next === "requestReset" ||
        next === "requestLink") &&
      !identifier.includes("@")
    )
      setIdentifier("")
    setStep(next)
  }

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

  async function advance() {
    switch (signIn.status) {
      case "complete":
        check(
          await signIn.finalize({
            navigate: authNavigation(destination),
          }),
        )
        return
      case "needs_second_factor":
      case "needs_client_trust":
        changeStep("chooseFactor")
        return
      case "needs_new_password":
        changeStep("newPassword")
        return
      default:
        throw new Error(
          "This attempt requires another sign-in method. Return to sign in and choose a different method.",
        )
    }
  }

  // The email may open in another tab. Continue only the attempt this tab started.
  const finishEmailLink = useEffectEvent(async () => {
    try {
      await advance()
    } catch (cause) {
      setError(getErrorMessage(cause, "Unable to finish sign-in."))
    }
  })
  const waitForLink = useEffectEvent(() =>
    signIn.emailLink.waitForVerification(),
  )
  const linkAttempt = step === "linkSent" ? signIn.id : undefined
  useEffect(() => {
    if (!linkAttempt) return
    let active = true
    void waitForLink()
      .then((result) => {
        if (!active) return
        check(result)
        return finishEmailLink()
      })
      .catch((cause) => {
        if (active)
          setError(
            getErrorMessage(cause, "This link expired. Request a new one."),
          )
      })
    return () => {
      active = false
    }
  }, [linkAttempt, linkVersion])

  async function requestReset() {
    resetIssued.current = false
    const attempt = await signIn.create({ identifier: address.trim() })
    // Keep the recovery response the same for an unregistered address.
    if (attempt.error?.code !== "form_identifier_not_found") {
      check(attempt)
      const sent = await signIn.resetPasswordEmailCode.sendCode()
      if (sent.error?.code !== "form_identifier_not_found") {
        check(sent)
        resetIssued.current = true
      }
    }
    changeStep("resetCode")
  }

  async function sendFactor(method: ChallengeMethod) {
    if (method === "email_code") check(await signIn.mfa.sendEmailCode())
    if (method === "phone_code") check(await signIn.mfa.sendPhoneCode())
    if (method === "passkey") {
      check(await signIn.mfa.passkey())
      await advance()
      return
    }
    setCode("")
    setFactor(method)
  }

  async function verifyFactor() {
    const params = { code: code.trim() }
    switch (factor) {
      case "email_code":
        check(await signIn.mfa.verifyEmailCode(params))
        break
      case "phone_code":
        check(await signIn.mfa.verifyPhoneCode(params))
        break
      case "totp":
        check(await signIn.mfa.verifyTOTP(params))
        break
      case "backup_code":
        check(await signIn.mfa.verifyBackupCode(params))
        break
      default:
        throw new Error("Choose a verification method to continue.")
    }
    await advance()
  }

  async function sendPhoneCode() {
    check(await signIn.phoneCode.sendCode({ phoneNumber: address.trim() }))
    changeStep("phoneCode")
  }

  async function sendEmailCode() {
    check(await signIn.emailCode.sendCode({ emailAddress: address.trim() }))
    changeStep("emailCode")
  }

  async function sendEmailLink() {
    const callback = new URL("/verify-link", window.location.origin)
    callback.searchParams.set("redirect_url", destination)
    check(
      await signIn.emailLink.sendLink({
        emailAddress: address.trim(),
        verificationUrl: callback.href,
      }),
    )
    setLinkVersion((version) => version + 1)
    changeStep("linkSent")
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(
      new FormData(event.currentTarget).get("password") ?? "",
    )
    void run(async () => {
      switch (step) {
        case "login":
          if (!passwordLogin) return
          check(
            await signIn.password(
              signIn.status === "needs_first_factor" &&
                signIn.identifier === address.trim()
                ? { password }
                : { identifier: address.trim(), password },
            ),
          )
          await advance()
          return
        case "requestReset":
          await requestReset()
          return
        case "requestPhone":
          await sendPhoneCode()
          return
        case "phoneCode":
          check(await signIn.phoneCode.verifyCode({ code: code.trim() }))
          await advance()
          return
        case "requestCode":
          await sendEmailCode()
          return
        case "requestLink":
        case "linkSent":
          await sendEmailLink()
          return
        case "resetCode":
          if (
            !resetIssued.current &&
            !(
              localStep === "login" &&
              firstFactor === "reset_password_email_code"
            )
          )
            throw new Error(
              "That code could not be verified. Check the code or request a new one.",
            )
          check(
            await signIn.resetPasswordEmailCode.verifyCode({
              code: code.trim(),
            }),
          )
          await advance()
          return
        case "newPassword":
          check(
            await signIn.resetPasswordEmailCode.submitPassword({ password }),
          )
          await advance()
          return
        case "emailCode":
          check(await signIn.emailCode.verifyCode({ code: code.trim() }))
          await advance()
          return
        case "factor":
          await verifyFactor()
          return
      }
    })
  }

  async function resend() {
    if (step === "resetCode") await requestReset()
    else if (step === "phoneCode") await sendPhoneCode()
    else if (step === "emailCode") await sendEmailCode()
    else if (factor) await sendFactor(factor)
    setNotice(step === "resetCode" ? resetHint : "A new code was sent.")
  }
  const description = {
    requestLink: "Enter the email you use for Shipyard.",
    linkSent: `Open the sign-in link sent to ${address} in this browser.`,
    methods: "Choose how to receive your sign-in details.",
    login: undefined,
    requestPhone: "Enter your phone number with its country code.",
    phoneCode: `Enter the sign-in code sent to ${address}.`,
    requestCode: "Enter the email you use for Shipyard.",
    requestReset: "Enter your account email to request a reset code.",
    emailCode: `Enter the sign-in code sent to ${address}.`,
    resetCode: resetHint,
    newPassword: "Choose a password for your Shipyard account.",
    chooseFactor: "Choose how to verify this sign-in.",
    factor:
      factor === "backup_code"
        ? "Enter one of your unused backup codes."
        : factor === "totp"
          ? "Enter the current code from your authenticator app."
          : `Enter the code sent by ${factor === "phone_code" ? "text message" : "email"}.`,
  }[step]

  if (existing.state !== "idle")
    return (
      <AuthSessionResume
        mode="login"
        blocked={existing.state === "blocked"}
        retry={existing.retry}
      />
    )
  return (
    <AuthViewShell
      mode="login"
      redirectUrl={redirectUrl}
      title={step === "login" ? undefined : headings[step]}
      description={description}
    >
      <div className="access-card">
        {failed ? (
          <AuthLoadError
            message="Sign-in couldn’t load."
            className="pt-1 pb-4"
          />
        ) : (
          step === "login" && (
            <AuthProviderButtons disabled={busy} social={social} />
          )
        )}
        <form className="access-form" onSubmit={submit} aria-busy={pending}>
          {identifierEntry && (
            <label className="access-label">
              {step === "login"
                ? identifierLabel
                : step === "requestPhone"
                  ? "Phone number"
                  : "Email address"}
              <Input
                type={
                  step === "login"
                    ? identifiers.length === 1
                      ? identifiers[0]?.type
                      : "text"
                    : step === "requestPhone"
                      ? "tel"
                      : "email"
                }
                autoCapitalize="none"
                autoComplete="username"
                className="access-field"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </label>
          )}
          {((step === "login" && passwordLogin) || step === "newPassword") && (
            <AuthPasswordField
              key={step}
              newPassword={step === "newPassword"}
              label={step === "newPassword" ? "New password" : "Password"}
            />
          )}
          {step === "login" && attributes?.passkey?.enabled && (
            <Button
              type="button"
              className="access-provider"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  check(await signIn.passkey({ flow: "discoverable" }))
                  await advance()
                })
              }
            >
              Sign in with a passkey
            </Button>
          )}
          {(step === "methods" || (step === "login" && !passwordLogin)) &&
            options.map((option) => (
              <Button
                key={option.strategy}
                type="button"
                className="access-provider"
                onClick={() => changeStep(option.step)}
              >
                {option.label}
              </Button>
            ))}
          {step === "chooseFactor" &&
            (methods.length ? (
              <FactorOptions
                methods={methods}
                disabled={busy}
                onChoose={(method) => void run(() => sendFactor(method))}
              />
            ) : (
              <p role="alert">
                No verification method is available for this account. Contact
                support for help.
              </p>
            ))}
          {codeEntry && (
            <label className="access-label">
              {factor === "backup_code" ? "Backup code" : "Verification code"}
              <Input
                className="access-field"
                required
                autoComplete="one-time-code"
                inputMode={factor === "backup_code" ? "text" : "numeric"}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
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
          {(step !== "login" || passwordLogin) &&
            step !== "methods" &&
            step !== "chooseFactor" && (
              <Button
                type="submit"
                pending={pending}
                disabled={busy}
                className="access-primary"
              >
                {pending ? "Please wait…" : submitLabels[step]}
              </Button>
            )}
          <div className="access-actions">
            {step === "login" ? (
              <>
                {passwordLogin && (!loaded || emailSettings?.enabled) && (
                  <button
                    type="button"
                    className="access-action"
                    disabled={busy}
                    onClick={() => changeStep("requestReset")}
                  >
                    Forgot password?
                  </button>
                )}
                {passwordLogin && alternative && (
                  <button
                    type="button"
                    className="access-action"
                    disabled={busy}
                    onClick={() => changeStep(alternative.step)}
                  >
                    {alternative.label}
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="access-action"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      check(await signIn.reset())
                      changeStep("login")
                    })
                  }
                >
                  Back to sign in
                </button>
                {step === "factor" && methods.length > 1 && (
                  <button
                    type="button"
                    className="access-action"
                    disabled={busy}
                    onClick={() => changeStep("chooseFactor")}
                  >
                    Use another method
                  </button>
                )}
                {(step === "resetCode" ||
                  step === "emailCode" ||
                  step === "phoneCode" ||
                  (step === "factor" &&
                    (factor === "email_code" || factor === "phone_code"))) && (
                  <button
                    type="button"
                    className="access-action"
                    disabled={busy}
                    onClick={() => void run(resend)}
                  >
                    Resend code
                  </button>
                )}
              </>
            )}
          </div>
        </form>
      </div>
    </AuthViewShell>
  )
}
