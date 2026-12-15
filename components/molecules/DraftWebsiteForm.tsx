"use client"

import { Label } from "@/components/atoms/label"
import { Button } from "@/components/atoms/button"
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from "react"
import { useRouter } from "next/navigation"
import { LoaderCircle } from "lucide-react"
import { toast } from "sonner"
import { createProductDraft } from "@/actions/product-drafts/actions"
import { Input } from "@/components/atoms/input"
import { productDraftStepPath } from "@/lib/productWizard/draft"
import { productWebsiteInputError } from "@/lib/productWizard/transform"
import { reviewableForm } from "@/lib/ui/webMcp"

export function DraftWebsiteForm({ websiteUrl }: { websiteUrl?: string }) {
  const router = useRouter()
  const [busy, startTransition] = useTransition()
  const [error, setError] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const started = useRef(false)
  function report(message: string) {
    setError(message)
    requestAnimationFrame(() => input.current?.focus())
  }
  function start(value: string) {
    if (busy) return
    const url = value.trim()
    const invalid = productWebsiteInputError(url)
    if (invalid) return report(invalid)
    setError("")
    startTransition(async () => {
      try {
        const result = await createProductDraft("member", url)
        if ("error" in result)
          return report(
            result.error || "Couldn’t start your draft. Please try again.",
          )
        const path = productDraftStepPath(
          "member",
          result.draftId,
          "configuration",
        )
        if (result.resumed) toast.success("Opened your existing draft.")
        router.replace(result.resumed ? path : path + "?start=1")
      } catch {
        report("Couldn’t start your draft. Please try again.")
      }
    })
  }
  const resume = useEffectEvent((url: string) => start(url))
  useEffect(() => {
    if (websiteUrl && !started.current) {
      started.current = true
      resume(websiteUrl)
    }
  }, [websiteUrl])

  return (
    <form
      aria-busy={busy}
      {...reviewableForm(
        "prepare_product_draft",
        "Fill in the website of a product to list. The member reviews the domain or subdomain before creating or resuming a private draft.",
      )}
      onSubmit={(event) => {
        event.preventDefault()
        start(input.current?.value ?? "")
      }}
    >
      <Label htmlFor="product-url" className="text-sm font-semibold">
        Product website
      </Label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <Input
          ref={input}
          id="product-url"
          name="websiteUrl"
          defaultValue={websiteUrl}
          required
          maxLength={2048}
          readOnly={busy}
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={error ? "product-url-error" : "product-url-hint"}
          onChange={() => setError("")}
          placeholder="yourproduct.com"
          className="h-11 min-w-0 flex-1 rounded-md shadow-none"
        />
        <Button
          size="auto"
          type="submit"
          disabled={busy}
          className="member-primary rounded-md bg-primary shadow-none min-h-11 disabled:opacity-75"
        >
          {busy ? (
            <>
              <LoaderCircle size={16} aria-hidden className="animate-spin" />
              Preparing draft…
            </>
          ) : (
            "Create draft"
          )}
        </Button>
      </div>
      {error ? (
        <p
          id="product-url-error"
          role="alert"
          className="mt-2 text-sm text-red-800"
        >
          {error}
        </p>
      ) : (
        <p id="product-url-hint" className="mt-2 text-xs text-[#526964]">
          Use a domain or subdomain without a path.
        </p>
      )}
    </form>
  )
}
