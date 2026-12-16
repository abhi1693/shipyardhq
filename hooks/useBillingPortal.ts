"use client"

import { navigateDocument } from "@/lib/ui/navigateDocument"
import { useTransition } from "react"
import { toast } from "sonner"
import { createBillingPortalAction } from "@/actions/member/billing/portal"

export function useBillingPortal() {
  const [pending, startTransition] = useTransition()
  function openPortal() {
    if (pending) return
    startTransition(async () => {
      try {
        const result = await createBillingPortalAction()
        if (result.link) await navigateDocument(result.link)
        else
          toast.error(
            result.error || "Unable to open billing. Please try again.",
          )
      } catch {
        toast.error("Unable to open billing. Please try again.")
      }
    })
  }
  return { pending, openPortal }
}
