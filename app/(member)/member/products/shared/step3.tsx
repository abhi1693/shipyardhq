"use client"

import { useState } from "react"
import { useFormContext, useWatch } from "react-hook-form"
import { BadgeDollarSign } from "lucide-react"
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/atoms/form"
import { Radio } from "@/components/atoms/radio"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from "@/components/atoms/select"
import { Input } from "@/components/atoms/input"
import { DraftFormSection } from "@/components/pages/products/_components/DraftFormSection"
import {
  CURRENCIES,
  priceInputError,
  parsePrice,
  wholeCurrency,
} from "@/lib/productWizard/price"
import type { ProductWizardInputEdit } from "@/lib/productWizard/schema"

const pricingOptions = [
  ["free", "Free", "No payment required."],
  ["freemium", "Freemium", "Free to start, with optional paid features."],
  ["subscription", "Subscription", "Customers pay on a recurring basis."],
  ["one_time", "One-time", "Customers pay once."],
  ["custom", "Custom", "Pricing depends on usage or a quote."],
] as const

function getDefaultCurrencyFromLocale() {
  if (typeof navigator === "undefined") return "USD"
  const locale = (navigator.language || "").toUpperCase()
  if (/-GB\b/.test(locale)) return "GBP"
  if (/-CA\b/.test(locale)) return "CAD"
  if (/-AU\b/.test(locale)) return "AUD"
  if (/-NZ\b/.test(locale)) return "NZD"
  if (/-IN\b/.test(locale)) return "INR"
  if (locale.startsWith("JA")) return "JPY"
  if (
    /-(AT|BE|CY|DE|EE|ES|FI|FR|GR|HR|IE|IT|LT|LU|LV|MT|NL|PT|SI|SK)\b/.test(
      locale,
    )
  ) {
    return "EUR"
  }
  return "USD"
}

export default function ProductPricing() {
  const form = useFormContext<ProductWizardInputEdit>()
  const [model, cents, currency] = useWatch({
    control: form.control,
    name: ["pricingModel", "startingPriceCents", "currencyCode"],
  })
  const [editing, setEditing] = useState<string | null>(null)
  const showPrice = model !== "free" && model !== "custom"
  const required = model === "subscription" || model === "one_time"
  const amount =
    editing ??
    (cents == null || !Number.isFinite(cents) ? "" : String(cents / 100))
  const options =
    currency && !CURRENCIES.some((item) => item.code === currency)
      ? [{ code: currency, name: currency }, ...CURRENCIES]
      : CURRENCIES

  const selected = options.find((option) => option.code === currency)

  function changeAmount(raw: string, nextCurrency = currency) {
    setEditing(raw)
    const code = nextCurrency || getDefaultCurrencyFromLocale()
    if (!nextCurrency && raw.trim())
      form.setValue("currencyCode", code, { shouldDirty: true })
    const next = parsePrice(raw, code)
    form.setValue("startingPriceCents", next ?? null, { shouldDirty: true })
    const message = priceInputError(next, code)
    if (message) form.setError("startingPriceCents", { message })
    else form.clearErrors("startingPriceCents")
  }

  return (
    <DraftFormSection
      title="Pricing"
      icon={BadgeDollarSign}
      contentClassName="space-y-5"
    >
      <FormField
        name="pricingModel"
        control={form.control}
        render={({ field }) => (
          <FormItem>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-semibold">
                How do customers pay?
              </legend>
              {pricingOptions.map(([value, label, description]) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 hover:bg-[#f5faf7] has-checked:border-[#245c4c] has-checked:bg-[#edf5f0]"
                >
                  <Radio
                    name={field.name}
                    value={value}
                    checked={field.value === value}
                    onChange={() => {
                      field.onChange(value)
                      if (value === "custom" || value === "free") {
                        form.setValue("startingPriceCents", null, {
                          shouldDirty: true,
                        })
                        form.setValue("currencyCode", null, {
                          shouldDirty: true,
                        })
                        setEditing(null)
                      } else if (!currency)
                        form.setValue(
                          "currencyCode",
                          getDefaultCurrencyFromLocale(),
                          { shouldDirty: true },
                        )
                      form.clearErrors([
                        "startingPriceCents",
                        "currencyCode",
                        "pricingModel",
                      ])
                    }}
                    className="size-4 shrink-0 accent-[#245c4c]"
                  />
                  <span className="grid gap-0.5">
                    <span className="text-sm font-medium">{label}</span>
                    <span className="text-[13px] text-[#526964]">
                      {description}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            <FormMessage />
          </FormItem>
        )}
      />
      {showPrice && (
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormField
            name="startingPriceCents"
            control={form.control}
            render={({ field }) => (
              <FormItem className="min-w-0">
                <FormLabel>
                  Starting price{!required && " (optional)"}
                </FormLabel>
                <FormControl>
                  <Input
                    ref={field.ref}
                    name={field.name}
                    value={amount}
                    aria-required={required}
                    maxLength={24}
                    data-entry-error={priceInputError(
                      parsePrice(amount, currency),
                      currency,
                    )}
                    inputMode={wholeCurrency(currency) ? "numeric" : "decimal"}
                    placeholder={
                      wholeCurrency(currency) ? "e.g. 900" : "e.g. 9.99"
                    }
                    onChange={(event) => changeAmount(event.target.value)}
                    onBlur={() => {
                      field.onBlur()
                      if (
                        !priceInputError(parsePrice(amount, currency), currency)
                      )
                        setEditing(null)
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            name="currencyCode"
            control={form.control}
            render={({ field }) => (
              <FormItem className="min-w-0">
                <FormLabel>Currency</FormLabel>
                <Select
                  name={field.name}
                  value={field.value ?? ""}
                  onValueChange={(next) => {
                    field.onChange(next)
                    form.clearErrors("currencyCode")
                    if (amount) changeAmount(amount, next)
                  }}
                >
                  <FormControl>
                    <SelectTrigger
                      ref={field.ref}
                      onBlur={field.onBlur}
                      className="w-full min-w-0 border-[#c9d9d0] bg-white shadow-none data-[size=default]:h-11"
                    >
                      <SelectValue placeholder="Choose a currency">
                        {selected && `${selected.code} — ${selected.name}`}
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {options.map(({ code, name }) => (
                      <SelectItem key={code} value={code}>
                        {code} — {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      )}
    </DraftFormSection>
  )
}
