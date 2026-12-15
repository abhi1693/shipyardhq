"use client"

import { type ReactNode } from "react"
import { useBillingPortal } from "@/hooks/useBillingPortal"
import { Button } from "@/components/atoms/button"

export function BillingPortalButton({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const { pending, openPortal } = useBillingPortal()
  return (
    <Button
      type="button"
      variant="outline"
      className={className}
      onClick={openPortal}
      disabled={pending}
    >
      {pending ? "Opening billing portal…" : children}
    </Button>
  )
}

export function SubscriptionRecoveryNotice({ message }: { message: string }) {
  return (
    <aside
      aria-label="Subscription payment"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
    >
      <p>{message}</p>
      <BillingPortalButton>Update payment method</BillingPortalButton>
    </aside>
  )
}
