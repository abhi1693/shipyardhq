"use client"

import { type SubmitEvent, useId, useState, useTransition } from "react"
import { Input } from "@/components/atoms/input"
import { Button } from "@/components/atoms/button"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { productWebsiteInputError } from "@/lib/productWizard/transform"
import { navigateDocument } from "@/lib/ui/navigateDocument"

export function ListingForm() {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const errorId = useId()

  function startListing(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const input = event.currentTarget.elements.namedItem("websiteUrl")
    if (!(input instanceof HTMLInputElement)) return
    const websiteUrl = input.value.trim()
    const issue = productWebsiteInputError(websiteUrl)
    if (issue) {
      setError(issue)
      input.focus()
      return
    }

    // Sign-in can redirect across origins. Start on our own listing route
    // while keeping the form-action policy restricted to this site.
    const destination = new URL(
      MEMBER_PRODUCTS_ADD_PATH,
      window.location.origin,
    )
    destination.searchParams.set("websiteUrl", websiteUrl)
    setError("")
    startTransition(async () => {
      try {
        await navigateDocument(destination)
      } catch {
        setError("Couldn’t open the listing form. Please try again.")
      }
    })
  }

  return (
    <form
      action={MEMBER_PRODUCTS_ADD_PATH}
      method="get"
      onSubmit={startListing}
      aria-label="Start a product listing"
      aria-busy={pending}
      noValidate
      className="edition-listing-form"
    >
      <Input
        name="websiteUrl"
        type="text"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Your product website"
        placeholder="Website URL"
        required
        maxLength={2048}
        readOnly={pending}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        onChange={() => setError("")}
      />
      <Button
        variant="ghost"
        size={null}
        type="submit"
        pending={pending}
        pendingLabel="Opening…"
      >
        List your product
      </Button>
      {error && (
        <p id={errorId} role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
