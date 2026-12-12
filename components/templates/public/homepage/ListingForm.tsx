"use client"

import type { FormEvent } from "react"
import { Input } from "@/components/atoms/input"
import { Button } from "@/components/atoms/button"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"

function startListing(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const websiteUrl = new FormData(event.currentTarget).get("websiteUrl")
  if (typeof websiteUrl !== "string") return

  // Clerk may redirect first-time visitors across origins. Keep form-action
  // restricted to self and start a page navigation to our own listing route.
  const destination = new URL(MEMBER_PRODUCTS_ADD_PATH, window.location.origin)
  destination.searchParams.set("websiteUrl", websiteUrl)
  window.location.assign(destination)
}

export function ListingForm() {
  return (
    <form
      action={MEMBER_PRODUCTS_ADD_PATH}
      method="get"
      onSubmit={startListing}
      aria-label="Start a product listing"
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
        placeholder="Your product URL"
        required
        maxLength={2048}
        pattern={String.raw`([Hh][Tt][Tt][Pp][Ss]?:\/\/)?[\p{L}\p{N}\-]+(\.[\p{L}\p{N}\-]+)+(:\d+)?([\/?#]\S*)?`}
        title="Enter a website such as example.com or https://example.com"
      />
      <Button variant="ghost" size={null} type="submit">
        List your product
      </Button>
    </form>
  )
}
