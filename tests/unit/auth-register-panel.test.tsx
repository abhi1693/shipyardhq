import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { fireEvent, screen } from "@testing-library/dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import AuthRegisterPanel from "@/components/organisms/AuthRegisterPanel"

const sdk = vi.hoisted(() => ({
  signUp: {
    status: "",
    emailAddress: "",
    missingFields: [] as string[],
    unverifiedFields: [] as string[],
    password: vi.fn(),
    sso: vi.fn(),
    verifications: { sendEmailCode: vi.fn(), verifyEmailCode: vi.fn() },
    finalize: vi.fn(),
    reset: vi.fn(),
  },
  fetchStatus: "idle",
  errors: { fields: {}, global: null as null | { message: string }[] },
}))
vi.mock("@clerk/nextjs", () => ({
  useClerk: () => ({
    loaded: true,
    __internal_environment: {
      userSettings: { socialProviderStrategies: ["oauth_github"] },
    },
  }),
  useSignUp: () => sdk,
}))
vi.mock("@/components/atoms/brand-logo", () => ({ BrandLogo: () => null }))
vi.mock("@/lib/analytics/openaiPixel", () => ({ measureRegistration: vi.fn() }))

const { signUp } = sdk
const { sendEmailCode, verifyEmailCode } = signUp.verifications
const ok = { error: null }
let root: Root
let container: HTMLDivElement

function needsCode() {
  Object.assign(signUp, {
    status: "missing_requirements",
    emailAddress: "maker@example.org",
    unverifiedFields: ["email_address"],
  })
  return ok
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.resetAllMocks()
  vi.spyOn(console, "debug").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  sdk.fetchStatus = "idle"
  sdk.errors = { fields: {}, global: null }
  Object.assign(signUp, {
    status: "",
    emailAddress: "",
    missingFields: [],
    unverifiedFields: [],
  })
  signUp.password.mockImplementation(async () => needsCode())
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function render() {
  act(() => root.render(<AuthRegisterPanel redirectUrl="#dashboard" />))
}

async function submit() {
  await act(async () => {
    fireEvent.submit(container.querySelector("form")!)
  })
}

describe("email registration", () => {
  it("offers recovery during a stalled password request without resubmitting or sending a code", async () => {
    vi.useFakeTimers()
    const request = Promise.withResolvers<{ error: { message: string } }>()
    signUp.password.mockReturnValueOnce(request.promise)
    render()
    for (const [label, value] of Object.entries({
      "First name": "Alex",
      "Last name": "Maker",
      "Email address": "maker@example.org",
      Password: "test-only-password",
    })) {
      act(() => {
        fireEvent.change(screen.getByLabelText(label), { target: { value } })
      })
    }
    await act(async () => {
      fireEvent.click(screen.getByText("Complete Registration"))
    })
    expect(signUp.password).toHaveBeenCalledWith({
      firstName: "Alex",
      lastName: "Maker",
      emailAddress: "maker@example.org",
      password: "test-only-password",
      legalAccepted: true,
    })
    expect(screen.getByText("Creating account...")).toBeDisabled()
    act(() => {
      vi.advanceTimersByTime(14999)
    })
    expect(screen.queryByRole("status")).toBeNull()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.getByRole("status")).toHaveTextContent("refresh")
    await submit()
    expect(signUp.password).toHaveBeenCalledOnce()
    await act(async () =>
      request.resolve({ error: { message: "Check failed" } }),
    )
    expect(screen.queryByRole("status")).toBeNull()
    expect(screen.getByRole("alert")).toHaveTextContent("Check failed")
    expect(screen.getByText("Complete Registration")).toBeEnabled()
    expect(sendEmailCode).not.toHaveBeenCalled()
  })

  it("switches to verification during a delayed send and prevents duplicate requests", async () => {
    vi.useFakeTimers()
    const send = Promise.withResolvers<typeof ok>()
    sendEmailCode.mockReturnValue(send.promise)
    render()
    expect(container.querySelector("#clerk-captcha")).toBeInTheDocument()
    await submit()
    expect(screen.getByLabelText("Verification code")).toBeVisible()
    expect(screen.getByText("Sending code...")).toBeDisabled()
    await submit()
    act(() => vi.advanceTimersByTime(15000))
    expect(screen.getByRole("status")).toHaveTextContent("refresh")
    expect(signUp.password).toHaveBeenCalledOnce()
    expect(sendEmailCode).toHaveBeenCalledOnce()
    expect(verifyEmailCode).not.toHaveBeenCalled()
    await act(async () => send.resolve(ok))
    expect(screen.queryByRole("status")).toBeNull()
    expect(screen.getByText("Resend code")).toBeEnabled()
  })

  it("retries only the failed send and logs no personal data", async () => {
    const traceId = "a".repeat(32)
    sendEmailCode
      .mockResolvedValueOnce({
        error: {
          clerkTraceId: traceId,
          errors: [
            { code: "network_error", message: "Failed for maker@example.org" },
          ],
        },
      })
      .mockResolvedValueOnce(ok)
    render()
    await submit()
    expect(screen.getByRole("alert")).toHaveTextContent("Failed")
    expect(console.warn).toHaveBeenCalledWith("[registration]", {
      step: "send",
      durationMs: expect.any(Number),
      code: "network_error",
      traceId,
    })
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(
      "maker@example.org",
    )
    await act(async () => {
      fireEvent.click(screen.getByText("Resend code"))
    })
    expect(screen.queryByRole("alert")).toBeNull()
    expect(screen.getByRole("status")).toHaveTextContent("A new code was sent.")
    expect(signUp.password).toHaveBeenCalledOnce()
    expect(sendEmailCode).toHaveBeenCalledTimes(2)
  })

  it("resumes a restored attempt without sending another code and can start again", async () => {
    needsCode()
    signUp.reset.mockImplementation(async () => {
      signUp.status = ""
      return ok
    })
    render()
    expect(screen.getByText(/maker@example.org/)).toBeVisible()
    expect(sendEmailCode).not.toHaveBeenCalled()
    await act(async () => {
      fireEvent.click(screen.getByText("Change email address"))
    })
    expect(screen.getByLabelText("Email address")).toBeVisible()
    expect(signUp.password).not.toHaveBeenCalled()
  })

  it("waits for required fields and respects Clerk errors and fetch state", async () => {
    needsCode()
    signUp.missingFields = ["first_name"]
    sdk.fetchStatus = "fetching"
    render()
    expect(screen.getByText("Complete Registration")).toBeDisabled()
    await submit()
    expect(signUp.password).not.toHaveBeenCalled()
    sdk.fetchStatus = "idle"
    sdk.errors.global = [{ message: "Check failed" }]
    render()
    expect(screen.getByRole("alert")).toHaveTextContent("Check failed")
    expect(screen.queryByLabelText("Verification code")).toBeNull()
  })

  it("only finalizes once verification completes the signup", async () => {
    needsCode()
    verifyEmailCode
      .mockResolvedValueOnce(ok)
      .mockImplementationOnce(async () => {
        signUp.status = "complete"
        return ok
      })
    signUp.finalize.mockResolvedValue(ok)
    render()
    act(() => {
      fireEvent.change(screen.getByLabelText("Verification code"), {
        target: { value: "123456" },
      })
    })
    await submit()
    expect(signUp.finalize).not.toHaveBeenCalled()
    await submit()
    expect(verifyEmailCode).toHaveBeenCalledWith({ code: "123456" })
    expect(signUp.finalize).toHaveBeenCalledOnce()
    expect(window.location.hash).toBe("#dashboard")
  })
})

it("carries the signup intent and return path through OAuth", async () => {
  const redirectUrl = "/member/products?tab=new&draft=1#details"
  signUp.sso.mockResolvedValueOnce(ok)
  act(() => root.render(<AuthRegisterPanel redirectUrl={redirectUrl} />))
  await act(async () => {
    fireEvent.click(
      screen.getByRole("button", { name: /continue with github/i }),
    )
  })
  expect(signUp.sso).toHaveBeenCalledWith({
    strategy: "oauth_github",
    legalAccepted: true,
    redirectUrl,
    redirectCallbackUrl:
      "/sso-callback?intent=signUp&redirect_url=" +
      encodeURIComponent(redirectUrl),
  })
})
