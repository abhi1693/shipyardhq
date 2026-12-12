"use client"

import { ProductDescriptionCard } from "@/components/molecules/ProductDescriptionCard"
import { ProductQuestions, type ProductAnswers } from "./ProductQuestions"
import { useState, useRef } from "react"
import { useFormContext, useWatch } from "react-hook-form"
import { Sparkles } from "lucide-react"
import { Button } from "@/components/atoms/button"

import { MAX_DESCRIPTION_LENGTH } from "@/lib/productWizard/constants"
import { cleanWebsiteUrlInput } from "@/lib/productWizard/transform"
import type { ProductWizardInputAdd } from "@/lib/productWizard/schema"

type Props = { disabled: boolean; questionsFor?: string }

export function DescriptionSuggestion(props: Props) {
  const website = useWatch({ name: "websiteUrl" })
  return (
    <Suggestion
      key={website}
      disabled={props.disabled}
      initiallyOpen={!!website && website === props.questionsFor}
    />
  )
}

function Suggestion({
  disabled,
  initiallyOpen,
}: {
  disabled: boolean
  initiallyOpen: boolean
}) {
  const [open, setOpen] = useState(initiallyOpen)
  const [needsDetails, setNeedsDetails] = useState(initiallyOpen)
  const [answers, setAnswers] = useState<ProductAnswers>({})
  const request = useRef<AbortController | null>(null)
  function close() {
    request.current?.abort()
    setOpen(false)
    setError("")
  }
  const form = useFormContext<ProductWizardInputAdd>()
  const current = useWatch({ control: form.control, name: "description" })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [proposal, setProposal] = useState<{
    text: string
    website: string
    previous: string
  }>()
  async function generate() {
    const website = cleanWebsiteUrlInput(form.getValues("websiteUrl"))
    const previous = form.getValues("description")
    setError("")
    setProposal(undefined)
    if (!website) {
      setError("Enter your product website first.")
      return
    }
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    try {
      const response = await fetch("/api/products/autofill", {
        method: "POST",
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(20000),
        ]),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: website,
          descriptionOnly: true,
          makerAnswers: open ? answers : undefined,
          descriptionGuidance: previous
            ?.trim()
            .slice(0, MAX_DESCRIPTION_LENGTH),
        }),
      })
      if (!response.ok) throw new Error()
      const text = (await response.json()).suggestion?.description
      if (controller.signal.aborted) return
      if (!text || text === previous) {
        setNeedsDetails(true)
        setOpen(true)
        if (open)
          setError(
            "Try adding a specific action and what happens next, or write the description yourself.",
          )
      } else {
        setOpen(false)
        setProposal({ text, website, previous })
      }
    } catch {
      if (controller.signal.aborted) return
      setError("Couldn’t draft a description. Your text is unchanged.")
    } finally {
      request.current = null
      setPending(false)
    }
  }
  function apply() {
    if (!proposal) return
    if (
      cleanWebsiteUrlInput(form.getValues("websiteUrl")) !== proposal.website ||
      form.getValues("description") !== proposal.previous
    ) {
      setError(
        "Your listing changed. Generate a fresh suggestion to keep your edits safe.",
      )
      setProposal(undefined)
      return
    }
    form.setValue("description", proposal.text, {
      shouldDirty: true,
      shouldValidate: true,
    })
    setProposal(undefined)
    setError("")
  }
  return (
    <div className="text-sm" aria-busy={pending}>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#245c4c] hover:underline disabled:opacity-50"
        disabled={disabled || pending}
        onClick={needsDetails ? () => setOpen(true) : generate}
      >
        <Sparkles size={14} aria-hidden />
        {pending
          ? "Writing…"
          : current?.trim()
            ? "Improve with AI"
            : "Write with AI"}
      </button>
      <ProductQuestions
        open={open}
        close={close}
        answers={answers}
        update={(next) => {
          setAnswers(next)
          setError("")
        }}
        submit={generate}
        pending={pending}
        error={error}
      />
      {!open && error && <p role="alert">{error}</p>}
      {proposal && (
        <div className="mt-2 space-y-3 rounded-md bg-[#edf5ef] p-3">
          <ProductDescriptionCard
            className="max-h-80 overflow-auto wrap-anywhere"
            description={proposal.text}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={disabled} size="sm" onClick={apply}>
              Use suggestion
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setProposal(undefined)}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
