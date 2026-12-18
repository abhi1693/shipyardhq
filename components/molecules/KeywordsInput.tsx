"use client"

import { Input } from "@/components/atoms/input"
import { Button } from "@/components/atoms/button"
import { useId, useMemo, useRef, useState } from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { MAX_KEYWORDS, MAX_KEYWORD_LENGTH } from "@/lib/productWizard/constants"
import { parseKeywords } from "@/lib/productWizard/transform"

function normalizeKeyword(raw: string) {
  const trimmed = raw.trim().replace(/\s+/g, " ")
  return trimmed.length ? trimmed.toLowerCase() : ""
}

function toKeywordsText(keywords: string[]) {
  return keywords.join(", ")
}

export function KeywordsInput({
  id,
  inputRef: onInput,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  value,
  onChange,
  onBlur,
  placeholder = "Type a keyword and press Enter",
  maxKeywords = MAX_KEYWORDS,
  maxKeywordLength = MAX_KEYWORD_LENGTH,
  className,
}: {
  id?: string
  inputRef?: (input: HTMLInputElement | null) => void
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  value?: string
  onChange: (next: string) => void
  onBlur?: () => void
  placeholder?: string
  maxKeywords?: number
  maxKeywordLength?: number
  className?: string
}) {
  const errorId = useId()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [draft, setDraft] = useState("")
  const [localError, setLocalError] = useState<string | null>(null)

  const keywords = useMemo(() => parseKeywords(value), [value])

  const canAddMore = keywords.length < maxKeywords

  function commitKeywords(nextKeywords: string[]) {
    const deduped = Array.from(new Set(nextKeywords.map(normalizeKeyword)))
      .filter(Boolean)
      .slice(0, maxKeywords)
    onChange(toKeywordsText(deduped))
  }

  function addFromString(input: string) {
    setLocalError(null)
    const parts = input
      .split(/[,|\n]/g)
      .map((p) => normalizeKeyword(p))
      .filter(Boolean)

    if (!parts.length) return
    if (!canAddMore) {
      setDraft(input)
      setLocalError(`Up to ${maxKeywords} keywords.`)
      return
    }

    const tooLong = parts.find((p) => p.length > maxKeywordLength)
    if (tooLong) {
      setDraft(input)
      setLocalError(`Use up to ${maxKeywordLength} characters per keyword.`)
      return
    }

    const next = Array.from(new Set([...keywords, ...parts]))
    if (next.length > maxKeywords) {
      setDraft(input)
      return setLocalError(
        `Up to ${maxKeywords} keywords. Remove one before adding more.`,
      )
    }
    commitKeywords(next)
    setDraft("")
  }

  function removeKeyword(keyword: string) {
    setLocalError(null)
    commitKeywords(keywords.filter((k) => k !== keyword))
  }

  return (
    <div ref={rootRef} className={cn("space-y-2", className)}>
      <div
        className={cn(
          "flex min-h-12 w-full cursor-text flex-wrap items-center gap-2 rounded-lg border border-[#C4C6CD] bg-white px-3 py-2 text-sm text-[#0b1c30] shadow-none transition-colors hover:bg-[#F8FAFC] focus-within:border-[#245c4c] focus-within:ring-2 focus-within:ring-[#245c4c]/15",
          !canAddMore && "bg-[#F8FAFC]",
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {keywords.map((k) => (
          <Button
            variant="ghost"
            size="auto"
            key={k}
            type="button"
            className="inline-flex max-w-[14rem] cursor-pointer items-center gap-1 rounded-md border border-[#d8e6dd] bg-[#edf5ef] px-2.5 py-1 text-xs font-medium leading-none text-[#0b1c30] hover:bg-[#dbece2]"
            onClick={(e) => {
              e.stopPropagation()
              removeKeyword(k)
            }}
            aria-label={"Remove " + k}
            title="Remove"
          >
            <span className="truncate">{k}</span>
            <X className="h-3.5 w-3.5 shrink-0 text-[#74777d]" />
          </Button>
        ))}

        <Input
          id={id}
          ref={(node) => {
            inputRef.current = node
            onInput?.(node)
          }}
          aria-invalid={!!localError || invalid}
          aria-describedby={localError ? errorId : describedBy}
          data-entry-error={localError ?? undefined}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            if (localError) setLocalError(null)
          }}
          onBlur={(e) => {
            const nextFocus =
              e.relatedTarget && e.relatedTarget instanceof Node
                ? e.relatedTarget
                : null
            if (nextFocus && rootRef.current?.contains(nextFocus)) {
              return
            }
            if (draft.trim().length) addFromString(draft)
            onBlur?.()
          }}
          placeholder={keywords.length ? "" : placeholder}
          disabled={!canAddMore}
          className="h-7 w-auto min-w-20 flex-1 border-0 shadow-none focus-visible:ring-0 bg-transparent p-0 text-sm outline-none placeholder:text-[#74777d] disabled:cursor-not-allowed disabled:opacity-60"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault()
              addFromString(draft)
              return
            }
            if (e.key === "Backspace" && !draft.length && keywords.length) {
              e.preventDefault()
              removeKeyword(keywords[keywords.length - 1])
            }
          }}
          onPaste={(e) => {
            const text = e.clipboardData?.getData("text/plain")
            if (!text) return
            if (!/[,\n]/.test(text)) return
            e.preventDefault()
            const { selectionStart, selectionEnd } = e.currentTarget
            addFromString(
              draft.slice(0, selectionStart ?? 0) +
                text +
                draft.slice(selectionEnd ?? draft.length),
            )
          }}
        />
      </div>

      {localError ? (
        <div id={errorId} role="alert" className="text-sm text-red-800">
          {localError}
        </div>
      ) : null}
    </div>
  )
}
