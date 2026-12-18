"use client"

import { Loader2, Sparkles } from "lucide-react"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog"
import { Textarea } from "@/components/atoms/textarea"

const contextQuestions = [
  ["audience", "Who is it for?", "Tutors with last-minute cancellations"],
  ["outcome", "What’s the result?", "The booking updates both calendars."],
  [
    "difference",
    "What makes it different?",
    "Tutors choose how long each offer lasts.",
  ],
] as const

export type ProductAnswers = Partial<
  Record<"workflow" | (typeof contextQuestions)[number][0], string>
>

export function ProductQuestions({
  open,
  close,
  answers,
  update,
  submit,
  pending,
  error,
}: {
  open: boolean
  close: () => void
  answers: ProductAnswers
  update: (answers: ProductAnswers) => void
  submit: () => void
  pending: boolean
  error: string
}) {
  function answer(
    key: keyof ProductAnswers,
    label: string,
    placeholder: string,
  ) {
    const required = key === "workflow"
    return (
      <label className="grid gap-1.5 text-sm font-semibold" key={key}>
        <span>{label}</span>
        <Textarea
          className="max-h-36 min-h-10 required:min-h-20 resize-none rounded-md border-[#cadbd2]! bg-white px-3 py-2 text-base leading-5 font-normal text-[#182e33] shadow-none placeholder:text-[#637871] focus-visible:border-[#38816b]! focus-visible:ring-2 focus-visible:ring-[#38816b]/15 md:text-sm"
          required={required}
          rows={required ? 3 : 1}
          maxLength={600}
          placeholder={placeholder}
          value={answers[key] ?? ""}
          disabled={pending}
          onChange={(event) =>
            update({ ...answers, [key]: event.target.value })
          }
        />
      </label>
    )
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
    >
      <DialogContent className="max-h-[92dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-lg border-[#dbe5df] bg-white p-0 text-[#182e33] sm:max-w-lg">
        <DialogHeader className="gap-1 px-5 pt-5 pr-12 text-left sm:px-6 sm:pr-12">
          <DialogTitle className="text-lg leading-6 tracking-tight">
            Tell us about your product
          </DialogTitle>
          <DialogDescription className="text-[#526964]">
            Share one example to get a draft you can edit.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 overflow-y-auto overscroll-contain p-5 sm:px-6">
          {answer(
            "workflow",
            "How does someone use it?",
            "For example, a tutor opens a cancelled slot and the next student on the waitlist gets a text.",
          )}
          <fieldset className="min-w-0 space-y-3.5 border-t border-[#dbe5df] pt-3">
            <legend className="mb-0! pr-3 text-xs font-semibold text-[#526964]">
              Optional details
            </legend>
            {contextQuestions.map(([key, label, example]) =>
              answer(key, label, example),
            )}
          </fieldset>
        </div>
        <div className="border-t border-[#dbe5df] bg-[#f7faf8] px-5 py-3.5 sm:px-6">
          {error && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="flex-row flex-wrap items-center justify-between gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              className="rounded-md border-0 px-1 text-[#405e54] max-[370px]:text-xs hover:bg-[#edf5f0] hover:text-[#245c4c]"
              onClick={close}
            >
              {pending ? "Cancel" : "Write it myself"}
            </Button>
            <Button
              type="button"
              className="rounded-md border-0 bg-[#245c4c] max-[370px]:px-2! max-[370px]:text-xs max-[370px]:[&_svg]:hidden text-white shadow-none hover:bg-[#194638] hover:shadow-none disabled:bg-[#e0eae5] disabled:text-[#526964] disabled:opacity-100"
              onClick={submit}
              pending={pending}
              disabled={!answers.workflow?.trim()}
            >
              {pending ? (
                <Loader2 className="motion-safe:animate-spin" aria-hidden />
              ) : (
                <Sparkles aria-hidden />
              )}
              Draft description
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
