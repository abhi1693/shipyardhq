"use client"

import {
  IconBrandX,
  IconBrandReddit,
  IconBrandProducthunt,
  IconBrandYcombinator,
  IconBrandGoogle,
  IconBrandOpenai,
  IconBrandClaude,
  IconBrandGoogleGemini,
  IconZoomQuestion,
  IconBrandWindows,
  IconSparkles,
  IconBrandDiscord,
  IconUsers,
  IconBrandLinkedin,
  IconBrandFacebook,
  IconDots,
} from "@tabler/icons-react"
import { useState, useTransition, type FormEvent } from "react"
import { Compass, LoaderCircle, Rocket } from "lucide-react"
import { useRouter } from "next/navigation"
import { completeOnboarding } from "@/actions/member/onboarding/actions"
import { Button } from "@/components/atoms/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select"
import AuthViewShell from "@/components/layout/AuthViewShell"
import { HEARD_FROM_LABELS } from "@/lib/onboardingSources"
import { sanitizeRedirectUrl } from "@/lib/auth/redirect"
import {
  MEMBER_ONBOARDING_PATH,
  MEMBER_OVERVIEW_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
} from "@/lib/routes"

const sourceIcons = {
  google: IconBrandGoogle,
  chatgpt: IconBrandOpenai,
  claude: IconBrandClaude,
  gemini: IconBrandGoogleGemini,
  perplexity: IconZoomQuestion,
  copilot: IconBrandWindows,
  "other-ai": IconSparkles,
  twitter: IconBrandX,
  reddit: IconBrandReddit,
  producthunt: IconBrandProducthunt,
  hackernews: IconBrandYcombinator,
  discord: IconBrandDiscord,
  friend: IconUsers,
  linkedin: IconBrandLinkedin,
  facebook: IconBrandFacebook,
  other: IconDots,
} satisfies Record<keyof typeof HEARD_FROM_LABELS, typeof IconBrandX>

const sources = (Object.keys(sourceIcons) as (keyof typeof sourceIcons)[])
  .map((value) => ({
    value,
    label: HEARD_FROM_LABELS[value],
    Icon: sourceIcons[value],
  }))
  .sort((a, b) => a.label.localeCompare(b.label, "en"))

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
  redirectSource,
}: {
  firstName?: string | null
  redirectTo?: string
  redirectSource?: string
}) {
  const router = useRouter()
  const [isBusy, startTransition] = useTransition()
  const [intent, setIntent] = useState("")
  const [source, setSource] = useState("")
  const [error, setError] = useState("")

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isBusy || !intent || !source) return
    const data = new FormData(event.currentTarget)
    setError("")
    startTransition(async () => {
      try {
        const result = await completeOnboarding(data)
        if (result.error) {
          setError(result.error)
          return
        }
        const target = sanitizeRedirectUrl(redirectTo, window.location.host)
        const resume =
          target &&
          !target.startsWith(MEMBER_ONBOARDING_PATH) &&
          (target.startsWith(`${MEMBER_PRODUCTS_ADD_PATH}?websiteUrl=`) ||
            (redirectSource === "navbar" && intent === "explore"))
        router.replace(resume ? target : MEMBER_OVERVIEW_PATH)
        router.refresh()
      } catch {
        setError("We couldn’t save your answers. Please try again.")
      }
    })
  }

  return (
    <AuthViewShell
      mode="onboarding"
      title={
        firstName?.trim()
          ? `Welcome, ${firstName.trim()}`
          : "Welcome to Shipyard"
      }
    >
      <form onSubmit={submit} aria-busy={isBusy} className="grid gap-6 text-sm">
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
                  <input
                    type="radio"
                    name="roleIntent"
                    value={value}
                    checked={intent === value}
                    onChange={() => setIntent(value)}
                    required
                  />
                </label>
              ),
            )}
          </div>
        </fieldset>
        <div className="grid gap-2">
          <label htmlFor="referral-source" className="font-semibold">
            How did you hear about us?
          </label>
          <Select
            name="heardFrom"
            required
            disabled={isBusy}
            value={source}
            onValueChange={setSource}
          >
            <SelectTrigger
              id="referral-source"
              className="w-full border-(--access-border) shadow-none data-[size=default]:h-11"
            >
              <SelectValue placeholder="Select a source" />
            </SelectTrigger>
            <SelectContent
              position="popper"
              avoidCollisions
              collisionPadding={12}
              className="max-h-[min(19rem,var(--radix-select-content-available-height,19rem))]"
            >
              {sources.map(({ value, label, Icon }) => (
                <SelectItem
                  key={value}
                  value={value}
                  textValue={label}
                  className="min-h-10"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon aria-hidden className="size-4 text-[#245c4c]" />
                    {label}
                  </span>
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
        <Button
          type="submit"
          className="access-primary"
          disabled={!intent || !source || isBusy}
        >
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
