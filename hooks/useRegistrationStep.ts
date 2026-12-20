"use client"

import { useState } from "react"

type RequestError = {
  clerkTraceId?: string
  code?: string
  errors?: Array<{ code?: string; meta?: { traceId?: string } }>
}

type RegistrationStep =
  "register" | "send" | "resend" | "verify" | "reset" | "finalize"

function reportStep(step: RegistrationStep, started: number, error?: unknown) {
  // Keep credentials, email addresses and raw Clerk responses out of diagnostics.
  const payload = error as RequestError | undefined
  const first = payload?.errors?.[0]
  const code = first?.code ?? payload?.code
  const traceId = payload?.clerkTraceId ?? first?.meta?.traceId
  const durationMs = Math.round(performance.now() - started)
  if (error) {
    console.warn("[registration]", {
      step,
      durationMs,
      code:
        typeof code === "string" && /^[a-z_]{2,80}$/.test(code)
          ? code
          : "unknown",
      traceId:
        typeof traceId === "string" && /^[a-f0-9-]{16,64}$/i.test(traceId)
          ? traceId
          : undefined,
    })
  } else {
    console.debug("[registration]", { step, durationMs })
  }
}

export function useRegistrationStep() {
  const [step, setStep] = useState<RegistrationStep | null>(null)

  async function runStep(
    step: RegistrationStep,
    request: () => Promise<{ error: unknown } | void>,
  ) {
    setStep(step)
    const started = performance.now()
    try {
      const result = await request()
      if (result?.error) throw result.error
      reportStep(step, started)
    } catch (cause) {
      reportStep(step, started, cause)
      throw cause
    } finally {
      setStep(null)
    }
  }

  return { step, runStep }
}
