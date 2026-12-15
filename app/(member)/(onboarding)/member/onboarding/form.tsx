"use client"

import { useActionState } from "react"
import { Compass, LoaderCircle, Rocket } from "lucide-react"
import { completeOnboarding } from "@/actions/member/onboarding/actions"
import { Radio } from "@/components/atoms/radio"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from "@/components/atoms/select"
import { Label } from "@/components/atoms/label"
import { Button } from "@/components/atoms/button"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { HEARD_FROM_LABELS } from "@/lib/onboardingSources"

const sources = Object.entries(HEARD_FROM_LABELS).sort(([, a], [, b]) =>
  a.localeCompare(b, "en"),
)

const roleIntentOptions = [
  {
    label: "Launch a product",
    value: "launch-product",
    description: "List my app and reach new users.",
    icon: Rocket,
  },
  {
    label: "Explore Shipyard",
    value: "explore",
    description: "Discover new tools and makers.",
    icon: Compass,
  },
]

export function OnboardingForm({
  firstName,
  redirectTo,
  fromNavbar,
}: {
  firstName?: string | null
  redirectTo?: string
  fromNavbar: boolean
}) {
  const [error, submit, isBusy] = useActionState(
    completeOnboarding.bind(null, redirectTo, fromNavbar),
    "",
  )

  return (
    <AuthViewShell
      mode="onboarding"
      title={
        firstName?.trim()
          ? `Welcome, ${firstName.trim()}`
          : "Welcome to Shipyard"
      }
    >
      <form action={submit} aria-busy={isBusy} className="grid gap-6 text-sm">
        <fieldset disabled={isBusy} className="min-w-0">
          <legend className="mb-3 font-semibold">What brings you here?</legend>
          <div className="grid gap-2.5">
            {roleIntentOptions.map(
              ({ value, label, description, icon: Icon }) => (
                <label key={value} className="onboarding-option">
                  <Icon aria-hidden />
                  <span className="grid gap-0.5">
                    <span className="font-semibold">{label}</span>
                    <span className="text-[13px] leading-5 text-(--access-muted)">
                      {description}
                    </span>
                  </span>
                  <Radio name="roleIntent" value={value} required />
                </label>
              ),
            )}
          </div>
        </fieldset>
        <div className="grid gap-2">
          <Label htmlFor="referral-source" className="font-semibold">
            How did you hear about us?
          </Label>
          <Select name="heardFrom" required disabled={isBusy}>
            <SelectTrigger
              id="referral-source"
              className="w-full border-(--access-border) bg-white text-base shadow-none data-[size=default]:h-11 sm:text-sm"
            >
              <SelectValue placeholder="Select a source" />
            </SelectTrigger>
            <SelectContent>
              {sources.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {error && (
          <p role="alert" className="access-message">
            {error}
          </p>
        )}
        <Button type="submit" className="access-primary" disabled={isBusy}>
          {isBusy ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              Saving…
            </>
          ) : (
            "Finish setup"
          )}
        </Button>
      </form>
    </AuthViewShell>
  )
}
