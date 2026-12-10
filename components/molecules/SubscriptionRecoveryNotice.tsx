"use client"

import { useTransition } from "react"
import { toast } from "sonner"
import { createBillingPortalAction } from "@/actions/member/billing/portal"
import { Button } from "@/components/atoms/button"

export function SubscriptionRecoveryNotice({ message }: { message: string }) {
  const [pending, startTransition] = useTransition()
  function openPortal() {
    startTransition(async () => {
      try {
        const result = await createBillingPortalAction()
        if (result.link) window.location.assign(result.link)
        else toast.error(result.error || "Unable to open billing portal")
      } catch {
        toast.error("Unable to open billing portal")
      }
    })
  }
  return (
    <aside
      aria-label="Subscription payment"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
    >
      <p>{message}</p>
      <Button
        type="button"
        variant="outline"
        onClick={openPortal}
        disabled={pending}
      >
        {pending ? "Opening billing portal…" : "Update payment method"}
      </Button>
    </aside>
  )
}
