import { Activity, act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { fireEvent, screen } from "@testing-library/dom"
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest"
import { AuthEmailLinkCallback } from "@/components/organisms/AuthEmailLinkCallback"
import { AuthCallbackStatus } from "@/components/molecules/AuthCallbackStatus"
import AuthLoginPanel from "@/components/organisms/AuthLoginPanel"
import AuthRegisterPanel from "@/components/organisms/AuthRegisterPanel"
import { AccountVerificationDialog } from "@/components/organisms/AccountVerificationDialog"
import { sanitizeRedirectUrl } from "@/lib/auth/redirect"

const sdk = vi.hoisted(() => ({
  loaded: true,
  failed: false,
  sessionId: undefined as string | undefined,
  verifyLink: vi.fn(),
  reload: vi.fn(),
  setActive: vi.fn(),
  userSettings: {} as Record<string, unknown>,
  signIn: {
    status: "needs_identifier",
    identifier: null,
    firstFactorVerification: null as null | {
      strategy: string
      status: string
      externalVerificationRedirectURL: URL
    },
    supportedSecondFactors: [] as { strategy: string }[],
    create: vi.fn(),
    password: vi.fn(),
    finalize: vi.fn(),
    reset: vi.fn(),
    emailCode: { sendCode: vi.fn(), verifyCode: vi.fn() },
    resetPasswordEmailCode: {
      sendCode: vi.fn(),
      verifyCode: vi.fn(),
      submitPassword: vi.fn(),
    },
    mfa: {
      sendEmailCode: vi.fn(),
      verifyEmailCode: vi.fn(),
      verifyTOTP: vi.fn(),
      verifyBackupCode: vi.fn(),
    },
  },
  signUp: {
    sso: vi.fn(),
    id: undefined as string | undefined,
    status: "",
    emailAddress: "",
    missingFields: [] as string[],
    unverifiedFields: [] as string[],
    verifications: { sendEmailCode: vi.fn(), verifyEmailCode: vi.fn() },
    create: vi.fn(),
    update: vi.fn(),
    finalize: vi.fn(),
  },
  session: {
    startVerification: vi.fn(),
    prepareFirstFactorVerification: vi.fn(),
    attemptFirstFactorVerification: vi.fn(),
    attemptSecondFactorVerification: vi.fn(),
  },
}))
vi.mock("@clerk/nextjs", () => ({
  useClerk: () => ({
    handleEmailLinkVerification: sdk.verifyLink,
    loaded: sdk.loaded,
    status: sdk.failed ? "error" : sdk.loaded ? "ready" : "loading",
    client: { signIn: sdk.signIn, reload: sdk.reload },
    session: sdk.sessionId ? { id: sdk.sessionId } : null,
    setActive: sdk.setActive,
    __internal_environment: { userSettings: sdk.userSettings },
  }),
  useSignIn: () => ({ signIn: sdk.signIn }),
  useSignUp: () => ({ signUp: sdk.signUp }),
  useSession: () => ({
    isLoaded: sdk.loaded,
    session: sdk.sessionId ? { id: sdk.sessionId } : sdk.session,
  }),
  ClerkFailed: () => null,
}))
vi.mock("@/components/molecules/BrandWordmark", () => ({
  BrandWordmark: () => null,
}))
const ok = { error: null }
let root: Root
let container: HTMLDivElement
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.resetAllMocks()
  sdk.loaded = true
  sdk.failed = false
  sdk.sessionId = undefined
  sessionStorage.clear()
  sdk.userSettings = {
    attributes: {
      email_address: {
        enabled: true,
        required: true,
        used_for_first_factor: true,
        first_factors: [],
      },
      first_name: { enabled: true, required: true },
      last_name: { enabled: true, required: true },
      password: { enabled: true, required: true },
    },
  }
  Object.assign(sdk.signIn, {
    firstFactorVerification: null,
    status: "needs_identifier",
    supportedSecondFactors: [],
  })
  Object.assign(sdk.signUp, {
    status: "",
    id: undefined,
    missingFields: [],
    unverifiedFields: [],
    emailAddress: "",
  })
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})
async function render(ui: ReactNode) {
  await act(async () => root.render(ui))
}
async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }))
  })
}
function fill(label: string, value: string) {
  act(() => {
    fireEvent.change(screen.getByLabelText(label, { exact: true }), {
      target: { value },
    })
  })
}

function configureEmail(firstFactors: string[]) {
  sdk.userSettings = {
    attributes: {
      password: { enabled: true, required: true },
      email_address: {
        enabled: true,
        used_for_first_factor: true,
        first_factors: firstFactors,
        verifications: ["email_code"],
      },
    },
  }
}

describe("Shipyard authentication forms", () => {
  it("shows progress until the email link completes, preserving a way back", async () => {
    const verification = Promise.withResolvers<void>()
    sdk.verifyLink.mockReturnValue(verification.promise)
    sdk.loaded = false
    await render(<AuthEmailLinkCallback />)
    expect(container.querySelector("[data-shimmer]")).toBeVisible()
    expect(sdk.verifyLink).not.toHaveBeenCalled()
    sdk.loaded = true
    await render(<AuthEmailLinkCallback />)
    expect(sdk.verifyLink).toHaveBeenCalledOnce()
    expect(container.querySelector("[data-shimmer]")).toBeVisible()
    await act(async () => verification.reject(new Error("expired")))
    expect(container.querySelector("[data-shimmer]")).toBeNull()
    expect(screen.getByRole("status")).toHaveTextContent(
      "could not be verified",
    )
    expect(
      screen.getByRole("link", { name: "Return to sign in" }),
    ).toHaveAttribute("href", "/login")
  })

  it("replaces stalled or failed callback loading with recovery", async () => {
    vi.useFakeTimers()
    try {
      const status = (
        <AuthCallbackStatus
          label="Confirming sign-in"
          login="/login?redirect_url=%2Fmember"
        />
      )
      await render(status)
      expect(container.querySelector("[data-shimmer]")).toBeVisible()
      await act(async () => {
        vi.advanceTimersByTime(15000)
      })
      expect(container.querySelector("[data-shimmer]")).toBeNull()
      expect(screen.getByRole("status")).toHaveTextContent("longer than usual")
      expect(
        screen.getByRole("link", { name: "Return to sign in" }),
      ).toHaveAttribute("href", "/login?redirect_url=%2Fmember")
      sdk.failed = true
      await render(
        <AuthCallbackStatus label="Confirming sign-in" login="/login" />,
      )
      expect(screen.getByRole("alert")).toHaveTextContent("couldn’t load")
      expect(screen.queryByText("Confirming sign-in")).toBeNull()
      expect(container.querySelector("[data-shimmer]")).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
  it("offers a reload after unavailable sign-in services without erasing a typed email", async () => {
    sdk.loaded = false
    await render(<AuthLoginPanel />)
    fill("Email address", "test@example.com")
    sdk.failed = true
    await render(<AuthLoginPanel />)
    expect(screen.getByLabelText("Email address")).toHaveValue(
      "test@example.com",
    )
    expect(screen.getByRole("alert")).toHaveTextContent("Sign-in couldn’t load")
    expect(screen.getByRole("button", { name: "Reload page" })).toBeEnabled()
    expect(container.querySelector("[data-shimmer]")).toBeNull()

    await render(<AuthRegisterPanel />)
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Registration couldn’t load",
    )
    expect(screen.getByRole("button", { name: "Reload page" })).toBeEnabled()
    expect(container.querySelector("[data-shimmer]")).toBeNull()
  })

  it("keeps sign-in fields available as provider options resolve", async () => {
    sdk.loaded = false
    await render(<AuthLoginPanel />)
    const email = screen.getByLabelText("Email address")
    fill("Email address", "test@example.com")
    expect(
      container.querySelector(".access-providers [data-shimmer]"),
    ).toBeTruthy()

    sdk.loaded = true
    await render(<AuthLoginPanel />)
    expect(screen.getByLabelText("Email address")).toBe(email)
    expect(email).toHaveValue("test@example.com")
    expect(container.querySelector("[data-shimmer]")).toBeNull()
  })

  it("replaces registration placeholders with fields or an actionable error", async () => {
    sdk.loaded = false
    await render(<AuthRegisterPanel />)
    expect(screen.getByRole("status")).toHaveTextContent("Loading registration")
    expect(container.querySelector("[inert] [data-shimmer]")).toBeTruthy()

    sdk.loaded = true
    await render(<AuthRegisterPanel />)
    expect(container.querySelector("[data-shimmer]")).toBeNull()
    expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled()

    sdk.userSettings = {}
    await render(<AuthRegisterPanel />)
    expect(screen.getByRole("alert")).toHaveTextContent("Refresh to try again")
    expect(container.querySelector("[data-shimmer]")).toBeNull()
  })

  it.each(["login", "register"])(
    "shows configured provider branding and forwards the exact strategy on %s",
    async (route) => {
      sdk.userSettings = {
        ...sdk.userSettings,
        socialProviderStrategies: [
          "oauth_github",
          "oauth_custom_example",
          "oauth_facebook",
          "oauth_google",
        ],
        social: {
          oauth_github: {
            enabled: true,
            authenticatable: true,
            name: "GitHub",
            logo_url: "https://img.clerk.com/static/github.png",
          },
          oauth_custom_example: {
            enabled: true,
            authenticatable: true,
            name: "Example ID",
            logo_url: "https://example.org/id.png",
          },
          oauth_facebook: {
            enabled: true,
            authenticatable: false,
            name: "Facebook",
          },
          oauth_google: {
            enabled: false,
            authenticatable: true,
            name: "Google",
          },
        },
      }
      const sso = sdk.signIn.create
      sso.mockRejectedValue(new Error("Unavailable"))
      await render(
        route === "login" ? <AuthLoginPanel /> : <AuthRegisterPanel />,
      )
      const buttons = screen.getAllByRole("button", { name: /Continue with/ })
      expect(buttons).toHaveLength(2)
      expect(buttons[0]).toHaveAccessibleName("Continue with GitHub")
      expect(buttons[0]?.querySelector("img")).toHaveAttribute(
        "src",
        "https://img.clerk.com/static/github.png",
      )
      expect(buttons[1]?.querySelector("img")).toHaveAttribute(
        "src",
        "https://example.org/id.png",
      )
      await click("Continue with Example ID")
      expect(sdk.signUp.sso).not.toHaveBeenCalled()
      expect(sso).toHaveBeenCalledWith(
        expect.objectContaining({ strategy: "oauth_custom_example" }),
      )
    },
  )
  it.each(["login", "register"])(
    "resumes a browser session discovered after rendering %s",
    async (mode) => {
      const form = () =>
        mode === "login" ? <AuthLoginPanel /> : <AuthRegisterPanel />
      await render(form())
      sdk.sessionId = "active"
      await render(form())
      expect(sdk.setActive).toHaveBeenCalledTimes(1)
      expect(sdk.setActive).toHaveBeenCalledWith({
        session: "active",
        navigate: expect.any(Function),
      })
      expect(screen.queryByLabelText("Password")).toBeNull()
    },
  )

  it("refreshes an existing Google session and preserves the submission destination", async () => {
    sdk.userSettings.socialProviderStrategies = ["oauth_google"]
    sdk.signIn.create.mockRejectedValue({
      errors: [
        { code: "session_exists", longMessage: "You're already signed in." },
      ],
    })
    sdk.reload.mockResolvedValue({ signedInSessions: [{ id: "google" }] })
    const destination =
      "/member/products/add?websiteUrl=https%3A%2F%2Fexample.com"
    await render(<AuthLoginPanel redirectUrl={destination} />)
    await click("Continue with Google")
    expect(sdk.reload).toHaveBeenCalledTimes(1)
    expect(sdk.setActive).toHaveBeenCalledWith({
      session: "google",
      navigate: expect.any(Function),
    })
    const decorateUrl = vi.fn(() => "#resumed")
    sdk.setActive.mock.calls[0][0].navigate({ session: {}, decorateUrl })
    expect(decorateUrl).toHaveBeenCalledWith(destination)
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("offers a retry instead of redirecting repeatedly when cookies do not stick", async () => {
    sessionStorage.setItem("shipyard:session-resume", String(Date.now()))
    sdk.sessionId = "active"
    await render(<AuthLoginPanel />)
    expect(sdk.setActive).not.toHaveBeenCalled()
    await click("Continue to Shipyard")
    expect(sdk.setActive).toHaveBeenCalledTimes(1)
  })

  it("never picks between multiple sessions on a password conflict", async () => {
    sdk.signIn.password.mockResolvedValue({ error: { code: "session_exists" } })
    sdk.reload.mockResolvedValue({
      signedInSessions: [{ id: "a" }, { id: "b" }],
    })
    await render(<AuthLoginPanel />)
    fill("Email address", "test@example.com")
    fill("Password", "example-password")
    await click("Sign in")
    expect(sdk.setActive).not.toHaveBeenCalled()
    expect(screen.getByText("Sign out and start over")).toBeTruthy()
  })

  it("keeps a product listing return URL through Google sign-in", async () => {
    sdk.userSettings.socialProviderStrategies = ["oauth_google"]
    const destination =
      "/member/products/add?websiteUrl=https%3A%2F%2Fshipyardhq.dev%2F"
    await render(<AuthLoginPanel redirectUrl={destination} />)
    await click("Continue with Google")
    expect(sdk.signIn.create).toHaveBeenCalledWith({
      strategy: "oauth_google",
      redirectUrl:
        window.location.origin +
        "/sso-callback?redirect_url=" +
        encodeURIComponent(destination),
      actionCompleteRedirectUrl: window.location.origin + destination,
    })
  })

  it("offers the current Google redirect if navigation stalls and never reuses it on retry", async () => {
    vi.useFakeTimers()
    try {
      sdk.userSettings.socialProviderStrategies = ["oauth_google"]
      const url = new URL("https://accounts.google.com/o/oauth2/auth")
      const verification = {
        strategy: "oauth_google",
        status: "unverified",
        externalVerificationRedirectURL: url,
      }
      sdk.signIn.create.mockResolvedValue({
        firstFactorVerification: verification,
      })
      await render(<AuthLoginPanel />)
      await click("Continue with Google")
      expect(sdk.signIn.create).toHaveBeenCalledWith({
        strategy: "oauth_google",
        redirectUrl:
          window.location.origin +
          "/sso-callback?redirect_url=%2Fmember%2Fproducts",
        actionCompleteRedirectUrl: window.location.origin + "/member/products",
      })
      sdk.signIn.firstFactorVerification = verification
      await act(async () => {
        vi.advanceTimersByTime(3000)
      })
      expect(
        screen.getByRole("link", { name: "Continue to Google" }),
      ).toHaveAttribute("href", url.href)
      await click("Continue with Google")
      await act(async () => {
        vi.advanceTimersByTime(15000)
      })
      expect(
        screen.queryByRole("link", { name: "Continue to Google" }),
      ).toBeNull()
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Couldn’t open the provider",
      )
      expect(
        screen.getByRole("button", { name: "Continue with Google" }),
      ).toBeEnabled()
    } finally {
      vi.useRealTimers()
    }
  })
  it("explains a stalled HTTP LAN login and releases the buttons", async () => {
    vi.useFakeTimers()
    vi.stubGlobal("isSecureContext", false)
    try {
      sdk.userSettings.socialProviderStrategies = ["oauth_google"]
      sdk.signIn.create.mockImplementation(() => new Promise(() => {}))
      await render(<AuthLoginPanel />)
      await click("Continue with Google")
      await act(async () => {
        vi.advanceTimersByTime(15000)
      })
      expect(screen.getByRole("alert")).toHaveTextContent("HTTPS or localhost")
      expect(
        screen.getByRole("button", { name: "Continue with Google" }),
      ).toBeEnabled()
    } finally {
      vi.useRealTimers()
    }
  })
  it("allows another provider after returning to registration during a pending redirect", async () => {
    sdk.userSettings.socialProviderStrategies = ["oauth_google", "oauth_github"]
    let fail!: () => void
    sdk.signIn.create
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            fail = () => reject(new Error("Stale request"))
          }),
      )
      .mockRejectedValueOnce(new Error("Try again"))
    function view(mode: "visible" | "hidden") {
      return (
        <Activity mode={mode}>
          <AuthRegisterPanel />
        </Activity>
      )
    }
    await render(view("visible"))
    await click("Continue with Google")
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toHaveAttribute("aria-busy", "true")
    await render(view("hidden"))
    await render(view("visible"))
    await click("Continue with Github")
    await act(async () => fail())
    expect(screen.getByRole("alert")).toHaveTextContent("Try again")
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeEnabled()
    expect(sdk.signIn.create).toHaveBeenCalledTimes(2)
  })
  it("requires an accepted reset code and a new password before finalizing", async () => {
    sdk.signIn.create.mockResolvedValue(ok)
    sdk.signIn.resetPasswordEmailCode.sendCode.mockResolvedValue(ok)
    sdk.signIn.resetPasswordEmailCode.verifyCode
      .mockResolvedValueOnce({ error: { longMessage: "Incorrect code" } })
      .mockImplementation(async () => {
        sdk.signIn.status = "needs_new_password"
        return ok
      })
    sdk.signIn.resetPasswordEmailCode.submitPassword.mockImplementation(
      async () => {
        sdk.signIn.status = "complete"
        return ok
      },
    )
    sdk.signIn.finalize.mockResolvedValue(ok)
    await render(<AuthLoginPanel />)
    await click("Forgot password?")
    fill("Email address", "maker@example.org")
    await click("Send code")
    fill("Verification code", "123456")
    await click("Verify code")
    expect(screen.getByRole("alert")).toHaveTextContent("Incorrect code")
    expect(sdk.signIn.finalize).not.toHaveBeenCalled()
    fill("Verification code", "234567")
    await click("Verify code")
    fill("New password", "example-password")
    await click("Save new password")
    expect(
      sdk.signIn.resetPasswordEmailCode.submitPassword,
    ).toHaveBeenCalledWith({ password: "example-password" })
    expect(sdk.signIn.finalize).toHaveBeenCalledOnce()
  })
  it("keeps unknown-email recovery neutral without attempting verification", async () => {
    sdk.signIn.create.mockResolvedValue({
      error: { code: "form_identifier_not_found" },
    })
    await render(<AuthLoginPanel />)
    await click("Forgot password?")
    fill("Email address", "unknown@example.org")
    await click("Send code")
    expect(screen.getByText(/If an account uses that email/)).toBeVisible()
    fill("Verification code", "123456")
    await click("Verify code")
    expect(sdk.signIn.resetPasswordEmailCode.verifyCode).not.toHaveBeenCalled()
    expect(sdk.signIn.finalize).not.toHaveBeenCalled()
  })
  it.each(["needs_client_trust", "needs_second_factor"])(
    "verifies a %s code with the second-factor API",
    async (status) => {
      sdk.signIn.password.mockImplementation(async () => {
        sdk.signIn.status = status
        sdk.signIn.supportedSecondFactors = [
          { strategy: "email_code" },
          { strategy: "backup_code" },
        ]
        return ok
      })
      sdk.signIn.mfa.sendEmailCode.mockResolvedValue(ok)
      sdk.signIn.mfa.verifyEmailCode.mockImplementation(async () => {
        sdk.signIn.status = "complete"
        return ok
      })
      sdk.signIn.finalize.mockResolvedValue(ok)
      await render(<AuthLoginPanel />)
      fill("Email address", "maker@example.org")
      fill("Password", "example-password")
      await click("Sign in")
      expect(sdk.signIn.finalize).not.toHaveBeenCalled()
      const first = Promise.withResolvers<typeof ok>()
      const second = Promise.withResolvers<typeof ok>()
      sdk.signIn.mfa.sendEmailCode
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise)
      await click("Email code")
      expect(
        screen.getByRole("button", { name: "Email code", busy: true }),
      ).toHaveAttribute("data-shimmer")
      expect(screen.getByRole("button", { name: "Backup code" })).toBeDisabled()
      await act(async () => first.resolve(ok))
      await click("Resend code")
      expect(
        screen.getByRole("button", { name: "Resend code", busy: true }),
      ).toHaveAttribute("data-shimmer")
      expect(
        screen.getByRole("button", { name: "Verify code" }),
      ).not.toHaveAttribute("data-shimmer")
      await act(async () => second.resolve(ok))
      expect(sdk.signIn.mfa.sendEmailCode).toHaveBeenCalledTimes(2)
      fill("Verification code", "123456")
      await click("Verify code")
      expect(sdk.signIn.mfa.verifyEmailCode).toHaveBeenCalledWith({
        code: "123456",
      })
      expect(sdk.signIn.emailCode.verifyCode).not.toHaveBeenCalled()
      expect(sdk.signIn.finalize).toHaveBeenCalledOnce()
    },
  )
  it("resumes registration, verifies email and collects missing details", async () => {
    Object.assign(sdk.signUp, {
      status: "missing_requirements",
      id: "attempt",
      emailAddress: "maker@example.org",
      unverifiedFields: ["email_address"],
    })
    sdk.signUp.verifications.verifyEmailCode.mockImplementation(async () => {
      sdk.signUp.unverifiedFields = []
      sdk.signUp.missingFields = ["first_name"]
      return ok
    })
    sdk.signUp.update.mockImplementation(async () => {
      sdk.signUp.status = "complete"
      sdk.signUp.missingFields = []
      return ok
    })
    sdk.signUp.finalize.mockResolvedValue(ok)
    await render(<AuthRegisterPanel />)
    fill("Verification code", "123456")
    await click("Verify email")
    expect(sdk.signUp.finalize).not.toHaveBeenCalled()
    fill("First name", "Alex")
    await click("Continue")
    expect(sdk.signUp.update).toHaveBeenCalledWith({
      firstName: "Alex",
      legalAccepted: true,
    })
    expect(sdk.signUp.finalize).toHaveBeenCalledOnce()
  })
  it("requires both factors before resuming an account change", async () => {
    const request = {
      level: "multi_factor" as const,
      complete: vi.fn(),
      cancel: vi.fn(),
    }
    sdk.session.startVerification.mockResolvedValue({
      status: "needs_first_factor",
      supportedFirstFactors: [{ strategy: "password" }],
    })
    sdk.session.attemptFirstFactorVerification.mockResolvedValue({
      status: "needs_second_factor",
      supportedSecondFactors: [{ strategy: "totp" }],
    })
    sdk.session.attemptSecondFactorVerification.mockResolvedValue({
      status: "complete",
    })
    await render(
      <AccountVerificationDialog request={request} onClose={() => {}} />,
    )
    await click("Password")
    fill("Password", "example-password")
    await click("Verify")
    expect(request.complete).not.toHaveBeenCalled()
    await click("Authenticator app")
    fill("Verification code", "123456")
    await click("Verify")
    expect(sdk.session.attemptSecondFactorVerification).toHaveBeenCalledWith({
      strategy: "totp",
      code: "123456",
    })
    expect(request.complete).toHaveBeenCalledOnce()
  })
  it("keeps verification-only email codes out of login and preserves recovery", async () => {
    configureEmail([])
    await render(<AuthLoginPanel />)
    expect(
      screen.queryByRole("button", {
        name: /Other sign-in options|Use an email code|Email me a sign-in link/,
      }),
    ).toBeNull()
    expect(
      screen.getByRole("button", { name: "Forgot password?" }),
    ).toBeVisible()
  })

  it.each([
    ["email_code", "Use an email code", "Sign in with a code"],
    ["email_link", "Email me a sign-in link", "Sign in with an email link"],
  ] as const)(
    "opens the only configured alternative directly for %s",
    async (strategy, label, title) => {
      configureEmail([strategy])
      await render(<AuthLoginPanel />)
      expect(
        screen.queryByRole("button", { name: "Other sign-in options" }),
      ).toBeNull()
      expect(
        screen.getAllByRole("button", {
          name: /Use an email code|Email me a sign-in link/,
        }),
      ).toHaveLength(1)
      await click(label)
      expect(screen.getByRole("heading", { name: title })).toBeVisible()
    },
  )

  it("signs in with a first-factor email code without asking for a password", async () => {
    configureEmail(["email_code", "email_link"])
    sdk.signIn.emailCode.sendCode.mockResolvedValue(ok)
    sdk.signIn.emailCode.verifyCode.mockImplementation(async () => {
      sdk.signIn.status = "complete"
      return ok
    })
    sdk.signIn.finalize.mockResolvedValue(ok)
    await render(<AuthLoginPanel />)
    await click("Other sign-in options")
    expect(
      screen.getByRole("button", { name: "Email me a sign-in link" }),
    ).toBeVisible()
    await click("Use an email code")
    fill("Email address", "maker@example.org")
    await click("Send code")
    expect(sdk.signIn.emailCode.sendCode).toHaveBeenCalledWith({
      emailAddress: "maker@example.org",
    })
    fill("Verification code", "246810")
    await click("Verify code")
    expect(sdk.signIn.emailCode.verifyCode).toHaveBeenCalledWith({
      code: "246810",
    })
    expect(sdk.signIn.password).not.toHaveBeenCalled()
    expect(sdk.signIn.finalize).toHaveBeenCalledOnce()
  })
  it("collects required usernames on the first screen, omits disabled fields and skips empty optional values", async () => {
    sdk.userSettings = {
      attributes: {
        username: { enabled: true, required: true },
        email_address: { enabled: true, required: true },
        first_name: { enabled: true, required: false },
        last_name: { enabled: false },
        password: { enabled: false },
      },
      usernameSettings: { min_length: 4, max_length: 64 },
    }
    sdk.signUp.create.mockResolvedValue({ error: { message: "Check input" } })
    await render(<AuthRegisterPanel />)
    expect(screen.getByLabelText("Username")).toBeRequired()
    expect(screen.getByLabelText("Username")).toHaveAttribute("minlength", "4")
    expect(screen.getByLabelText(/First name/)).not.toBeRequired()
    expect(screen.queryByLabelText("Password")).toBeNull()
    expect(screen.queryByLabelText("Last name")).toBeNull()
    fill("Email address", "alex@example.org")
    await click("Create account")
    expect(sdk.signUp.create).not.toHaveBeenCalled()
    fill("Username", "alex123")
    await click("Create account")
    expect(sdk.signUp.create).toHaveBeenCalledWith({
      emailAddress: "alex@example.org",
      username: "alex123",
      legalAccepted: true,
    })
  })
  it.each([true, false])(
    "honors username sign-in independently of registration (enabled %s)",
    async (enabled) => {
      sdk.userSettings = {
        attributes: {
          username: {
            enabled: true,
            required: true,
            used_for_first_factor: enabled,
          },
          email_address: { enabled: true, used_for_first_factor: true },
          password: { enabled: true },
        },
      }
      await render(<AuthLoginPanel />)
      const label = enabled ? "Email address or username" : "Email address"
      expect(screen.getByLabelText(label)).toHaveAttribute(
        "type",
        enabled ? "text" : "email",
      )
      if (enabled) {
        sdk.signIn.password.mockResolvedValue({
          error: { message: "Check input" },
        })
        fill(label, "alex123")
        fill("Password", "example-password")
        await click("Sign in")
        expect(sdk.signIn.password).toHaveBeenCalledWith({
          identifier: "alex123",
          password: "example-password",
        })
      }
    },
  )

  it("starts a registration and waits for email ownership before activation", async () => {
    sdk.signUp.create.mockImplementation(async () => {
      Object.assign(sdk.signUp, {
        id: "attempt",
        status: "missing_requirements",
        emailAddress: "maker@example.org",
        unverifiedFields: ["email_address"],
      })
      return ok
    })
    sdk.signUp.verifications.sendEmailCode.mockResolvedValue(ok)
    sdk.signUp.verifications.verifyEmailCode.mockImplementation(async () => {
      sdk.signUp.status = "complete"
      return ok
    })
    sdk.signUp.finalize.mockResolvedValue(ok)
    await render(<AuthRegisterPanel />)
    fill("First name", "Alex")
    fill("Last name", "Maker")
    fill("Email address", "maker@example.org")
    fill("Password", "example-password")
    await click("Create account")
    expect(sdk.signUp.verifications.sendEmailCode).toHaveBeenCalledOnce()
    expect(sdk.signUp.finalize).not.toHaveBeenCalled()
    await click("Resend code")
    fill("Verification code", "246810")
    await click("Verify email")
    expect(sdk.signUp.finalize).toHaveBeenCalledOnce()
  })
  it("cancels an account change when verification is dismissed", async () => {
    const request = {
      level: "first_factor" as const,
      complete: vi.fn(),
      cancel: vi.fn(),
    }
    sdk.session.startVerification.mockResolvedValue({
      status: "needs_first_factor",
      supportedFirstFactors: [{ strategy: "password" }],
    })
    await render(
      <AccountVerificationDialog request={request} onClose={() => {}} />,
    )
    await click("Close")
    expect(request.cancel).toHaveBeenCalledOnce()
    expect(request.complete).not.toHaveBeenCalled()
  })
  it("preserves local destinations and rejects unsafe returns", () => {
    expect(sanitizeRedirectUrl("/member?tab=tools", "localhost")).toBe(
      "/member?tab=tools",
    )
    expect(
      sanitizeRedirectUrl("//external.example", "localhost"),
    ).toBeUndefined()
    expect(
      sanitizeRedirectUrl("/\\external.example", "localhost"),
    ).toBeUndefined()
  })
})
