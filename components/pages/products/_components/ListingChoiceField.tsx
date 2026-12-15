"use client"

import { useState } from "react"
import { useFormContext } from "react-hook-form"
import { Check, ChevronDown, Search, Tags, Target } from "lucide-react"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog"
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/atoms/form"
import { Input } from "@/components/atoms/input"
import { ScrollArea } from "@/components/atoms/scroll-area"
import { CategoryIcon } from "@/components/molecules/CategoryIcons"
import { MAX_LISTING_CHOICES } from "@/lib/productWizard/constants"
import type { ProductWizardInputEdit } from "@/lib/productWizard/schema"
import { PRODUCT_WIZARD_DROPDOWN_TRIGGER_CLASS } from "../_shared/dropdownStyles"

type Choice = {
  id: string
  name: string
  icon?: string | null
  websiteUrl?: string | null
}
type Props = {
  name: "categoryIds" | "alternativeIds"
  options: Choice[]
}

export function ListingChoiceField({ name, options }: Props) {
  const form = useFormContext<ProductWizardInputEdit>()
  const categories = name === "categoryIds"
  const Icon = categories ? Tags : Target
  const label = categories ? "Categories" : "Alternatives"
  const noun = label.toLowerCase()
  return (
    <FormField
      name={name}
      control={form.control}
      render={({ field }) => {
        const ids = Array.isArray(field.value) ? field.value : []
        const names = ids.map(
          (id) =>
            options.find((option) => option.id === id)?.name ?? "Unavailable",
        )
        let hint = "Choose similar products to appear on comparison pages."
        if (categories)
          hint = names.length
            ? `${names[0]} is your primary category.`
            : "Choose at least one category before publishing."
        if (!options.length) hint = `No ${noun} are available.`
        return (
          <FormItem className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <FormLabel>{label}</FormLabel>
              <span className="text-xs tabular-nums text-[#526964]">
                {ids.length}/{MAX_LISTING_CHOICES}
              </span>
            </div>
            <Dialog>
              <FormControl>
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    ref={field.ref}
                    onBlur={field.onBlur}
                    variant="outline"
                    size="auto"
                    disabled={!options.length && !ids.length}
                    className={`${PRODUCT_WIZARD_DROPDOWN_TRIGGER_CLASS} min-w-0 justify-start gap-2 text-left`}
                  >
                    <Icon aria-hidden />
                    <span className="flex-1 truncate">
                      {names.join(", ") ||
                        `Select up to ${MAX_LISTING_CHOICES} ${noun}`}
                    </span>
                    <ChevronDown aria-hidden />
                  </Button>
                </DialogTrigger>
              </FormControl>
              <DialogContent className="gap-0 p-0 text-[#182e33] sm:max-w-md">
                <DialogHeader className="px-5 pt-5">
                  <DialogTitle>Select {noun}</DialogTitle>
                  <DialogDescription className="text-[#526964]">
                    Choose up to {MAX_LISTING_CHOICES} {noun}.
                  </DialogDescription>
                </DialogHeader>
                <ChoiceList
                  options={options}
                  noun={noun}
                  initial={ids}
                  categories={categories}
                  apply={(next) => {
                    field.onChange(next)
                    if (categories)
                      form.setValue("categoryId", next[0] ?? "", {
                        shouldDirty: true,
                      })
                  }}
                />
              </DialogContent>
            </Dialog>
            <FormDescription className="text-xs text-[#526964]">
              {hint}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}

// Mounted inside the dialog so Cancel and Escape both discard pending choices.
function ChoiceList({
  options,
  noun,
  categories,
  initial,
  apply,
}: {
  options: Choice[]
  noun: string
  categories: boolean
  initial: string[]
  apply: (ids: string[]) => void
}) {
  const [ids, setIds] = useState(initial)
  const [query, setQuery] = useState("")
  const filter = query.toLowerCase().trim()
  const selected = ids.map(
    (id) => options.find((c) => c.id === id) ?? { id, name: "Unavailable" },
  )
  const remaining = options.filter(
    (c) =>
      !ids.includes(c.id) &&
      (c.name.toLowerCase().includes(filter) ||
        c.websiteUrl?.toLowerCase().includes(filter)),
  )
  const full = ids.length >= MAX_LISTING_CHOICES
  const rows: Choice[] = [...selected, ...remaining]

  return (
    <>
      <div className="relative m-4">
        <Search
          aria-hidden
          className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#526964]"
        />
        <Input
          type="search"
          aria-label={`Search ${noun}`}
          placeholder={`Search ${noun}`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="pl-9"
        />
      </div>
      <ScrollArea
        key={filter}
        className="h-[clamp(7rem,calc(100dvh-16rem),20rem)] border-y"
      >
        <div className="grid gap-1 p-2">
          {rows.map((option, i) => {
            const checked = i < ids.length
            return (
              <div
                key={option.id}
                className={`flex min-w-0 items-center gap-1 rounded-md ${checked ? "bg-[#e3f2e9]" : ""}`}
              >
                <Button
                  type="button"
                  size="auto"
                  variant="ghost"
                  aria-pressed={checked}
                  disabled={full && !checked}
                  className="min-h-11 min-w-0 flex-1 justify-start border-0 px-3 py-2 text-left font-medium whitespace-normal hover:bg-[#edf5f0]"
                  onClick={() =>
                    setIds(
                      checked
                        ? ids.filter((id) => id !== option.id)
                        : [...ids, option.id],
                    )
                  }
                >
                  {categories && (
                    <CategoryIcon icon={option.icon ?? null} size={16} />
                  )}
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    {option.name}
                    {option.websiteUrl && (
                      <span className="block truncate text-xs text-[#526964]">
                        {option.websiteUrl}
                      </span>
                    )}
                  </span>
                  {checked && categories && i === 0 && (
                    <span className="text-xs text-[#245c4c]">Primary</span>
                  )}
                  {checked && <Check aria-hidden className="text-[#245c4c]" />}
                </Button>
                {categories && checked && i > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Make ${option.name} primary`}
                    className="mr-1 px-2 text-xs text-[#245c4c]"
                    onClick={() =>
                      setIds([
                        option.id,
                        ...ids.filter((id) => id !== option.id),
                      ])
                    }
                  >
                    Make primary
                  </Button>
                )}
              </div>
            )
          })}
          {!remaining.length && (
            <p role="status" className="p-3 text-center text-sm text-[#526964]">
              {filter ? `No other ${noun} match.` : `No more ${noun}.`}
            </p>
          )}
        </div>
      </ScrollArea>
      <div className="flex flex-wrap items-center gap-2 p-3">
        <span role="status" className="mr-auto text-xs text-[#526964]">
          {ids.length} of {MAX_LISTING_CHOICES} selected
        </span>
        <DialogClose asChild>
          <Button type="button" variant="ghost">
            Cancel
          </Button>
        </DialogClose>
        <DialogClose asChild>
          <Button
            type="button"
            onClick={() => apply(ids)}
            className="bg-[#245c4c] text-white"
          >
            Apply
          </Button>
        </DialogClose>
      </div>
    </>
  )
}
