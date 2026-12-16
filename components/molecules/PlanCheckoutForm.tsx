"use client"

import { useActionState, type ReactNode } from "react"
import { LoaderCircle } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { hasPixelConsent, pixelId } from "@/lib/analytics/openaiPixel"
import { choosePlanForCheckout } from "@/actions/member/products/actions"

export function PlanCheckoutForm({
  context,
  children,
  label,
}: {
  context: Parameters<typeof choosePlanForCheckout>[0]
  children: ReactNode
  label: string
}) {
  const [error, submit, pending] = useActionState(
    async (_: string | null, data: FormData) => {
      const result = await choosePlanForCheckout(context, data)
      if ("error" in result) return result.error
      try {
        if (pixelId && hasPixelConsent()) {
          window.oaiq?.("measure", "checkout_started", { type: "contents" })
        }
      } finally {
        window.location.assign(result.checkoutUrl)
      }
      return null
    },
    null,
  )

  return (
    <form action={submit} aria-busy={pending}>
      {children}
      {error && !pending && (
        <p className="mb-3 text-sm leading-5 text-red-700" role="alert">
          {error}
        </p>
      )}
      <Button
        size="auto"
        type="submit"
        pending={pending}
        className="member-primary w-full bg-primary"
      >
        {pending && (
          <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
        )}
        {label}
      </Button>
    </form>
  )
}
