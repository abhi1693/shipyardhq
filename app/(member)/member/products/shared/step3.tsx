"use client"

import React, { useEffect, useMemo, useState } from "react"
import { useFormContext, useWatch } from "react-hook-form"
import {
  BadgeDollarSign,
  Database,
  HandHeart,
  Info,
  Repeat,
} from "lucide-react"
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/atoms/form"
import { Input } from "@/components/atoms/input"
import { SearchableSelect } from "@/components/molecules/SearchableSelect"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/atoms/tooltip"
import { DraftFormSection } from "@/components/pages/products/_components/DraftFormSection"
import { PRODUCT_WIZARD_DROPDOWN_TRIGGER_CLASS } from "@/components/pages/products/_shared/dropdownStyles"

type CurrencyOption = { code: string; name: string }

const INFO_TRIGGER_CLASS =
  "inline-flex h-5 w-5 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"

const CURRENCIES: readonly CurrencyOption[] = [
  { code: "USD", name: "US Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "INR", name: "Indian Rupee" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "CHF", name: "Swiss Franc" },
  { code: "SEK", name: "Swedish Krona" },
  { code: "NOK", name: "Norwegian Krone" },
  { code: "DKK", name: "Danish Krone" },
  { code: "PLN", name: "Polish Złoty" },
  { code: "CZK", name: "Czech Koruna" },
  { code: "BRL", name: "Brazilian Real" },
  { code: "MXN", name: "Mexican Peso" },
  { code: "SGD", name: "Singapore Dollar" },
  { code: "HKD", name: "Hong Kong Dollar" },
  { code: "NZD", name: "New Zealand Dollar" },
  { code: "ZAR", name: "South African Rand" },
  { code: "KRW", name: "South Korean Won" },
]

const PRICING_OPTIONS = [
  {
    value: "free",
    label: "Free",
    description: "No payment required.",
    icon: HandHeart,
  },
  {
    value: "freemium",
    label: "Freemium",
    description: "Free entry with paid upgrades.",
    icon: BadgeDollarSign,
  },
  {
    value: "subscription",
    label: "Subscription",
    description: "Monthly or annual recurring revenue.",
    icon: Repeat,
  },
  {
    value: "one_time",
    label: "One-time",
    description: "Flat purchase or perpetual license.",
    icon: Database,
  },
  {
    value: "custom",
    label: "Custom",
    description: "Sales-led, usage-based, or quote-only.",
    icon: BadgeDollarSign,
  },
]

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

function getCurrencySymbol(currency: string) {
  try {
    const parts = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0)
    return parts.find((p) => p.type === "currency")?.value ?? currency
  } catch {
    return currency
  }
}

function getCurrencyFractionDigits(currency?: string) {
  if (!currency) return 2
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits
  } catch {
    return 2
  }
}

function normalizeMoneyInput(raw: string) {
  const cleaned = raw.replace(",", ".").replace(/[^\d.]/g, "")
  const parts = cleaned.split(".")
  let head = parts[0] ?? ""
  const tail = parts.slice(1)
  if (head === "") head = "0"
  if (!tail.length) return head
  return `${head}.${tail.join("")}`
}

export default function Step2({
  rightOfPricing,
}: {
  rightOfPricing?: React.ReactNode
}) {
  const form = useFormContext()
  const pricingModel = useWatch({
    control: form.control,
    name: "pricingModel",
  }) as string
  const startingPriceCents = useWatch({
    control: form.control,
    name: "startingPriceCents",
  }) as number | string | undefined
  const currencyCode = useWatch({
    control: form.control,
    name: "currencyCode",
  }) as string | undefined
  const disablePrice = pricingModel === "free" || pricingModel === "custom"
  const requirePrice =
    pricingModel === "subscription" || pricingModel === "one_time"
  const [editingPrice, setEditingPrice] = useState<string | null>(null)
  const currencySymbol = useMemo(() => {
    if (!currencyCode) return ""
    return getCurrencySymbol(currencyCode)
  }, [currencyCode])

  const fractionDigits = useMemo(
    () => getCurrencyFractionDigits(currencyCode),
    [currencyCode],
  )

  const currencyOptions = useMemo(() => {
    return CURRENCIES.map((c) => {
      const symbol = getCurrencySymbol(c.code)
      return {
        value: c.code,
        label: `${c.code} — ${c.name}`,
        icon: (
          <span
            className="tabular-nums text-muted-foreground"
            aria-hidden="true"
          >
            {symbol}
          </span>
        ),
      }
    })
  }, [])

  const priceText =
    editingPrice ??
    (startingPriceCents == null
      ? ""
      : (
          Number(startingPriceCents) / Math.pow(10, fractionDigits || 2)
        ).toFixed(fractionDigits || 2))
  const parsedPrice = useMemo(() => {
    const normalized = normalizeMoneyInput(priceText)
    if (!normalized) return null
    const num = Number(normalized)
    if (!Number.isFinite(num)) return null
    return num
  }, [priceText])

  const formattedPrice = useMemo(() => {
    if (disablePrice || !currencyCode || parsedPrice == null) return null
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currencyCode,
      }).format(parsedPrice)
    } catch {
      return `${currencyCode} ${parsedPrice.toFixed(fractionDigits)}`
    }
  }, [currencyCode, disablePrice, fractionDigits, parsedPrice])

  useEffect(() => {
    if (disablePrice) return
    if (currencyCode) return
    form.setValue("currencyCode" as any, getDefaultCurrencyFromLocale(), {
      shouldDirty: false,
      shouldTouch: false,
      shouldValidate: false,
    })
  }, [currencyCode, disablePrice, form])

  function setCentsFromPriceText(
    nextText: string,
    opts?: { validate?: boolean },
  ) {
    const normalized = normalizeMoneyInput(nextText)
    if (!normalized) {
      form.setValue("startingPriceCents" as any, undefined, {
        shouldDirty: true,
        shouldValidate: false,
      })
      return
    }
    const num = Number(normalized)
    if (!Number.isFinite(num)) return
    const cents = Math.round(num * Math.pow(10, fractionDigits || 2))
    form.setValue("startingPriceCents" as any, cents, {
      shouldDirty: true,
      shouldValidate: Boolean(opts?.validate),
    })
  }

  return (
    <DraftFormSection
      title="Pricing"
      icon={BadgeDollarSign}
      contentClassName="space-y-4"
    >
      <FormField
        name="pricingModel"
        control={form.control}
        render={({ field }) => (
          <FormItem>
            <FormLabel className="sr-only">Pricing model</FormLabel>
            <div
              role="group"
              aria-label="Pricing model"
              className="flex flex-wrap gap-2"
            >
              {PRICING_OPTIONS.map(
                ({ value, label, icon: Icon, description }) => (
                  <button
                    type="button"
                    key={value}
                    title={description}
                    aria-pressed={field.value === value}
                    className="flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 text-sm text-[#526964] hover:bg-[#f5faf7] aria-pressed:border-[#245c4c] aria-pressed:bg-[#e7f2eb] aria-pressed:font-semibold aria-pressed:text-[#245c4c]"
                    onClick={() => field.onChange(value)}
                  >
                    <Icon size={15} aria-hidden />
                    {label}
                  </button>
                ),
              )}
            </div>
            <FormMessage />
          </FormItem>
        )}
      />
      {!disablePrice && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,165px),1fr))] gap-3">
          <FormField
            name="startingPriceCents"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between gap-3">
                  <FormLabel className="flex items-center gap-2">
                    Starting price
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className={INFO_TRIGGER_CLASS}
                          aria-label="Starting price help"
                        >
                          <Info className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" sideOffset={6}>
                        Enter a number like 9.99.
                      </TooltipContent>
                    </Tooltip>
                  </FormLabel>
                  {formattedPrice ? (
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {formattedPrice}
                    </span>
                  ) : null}
                </div>

                <FormControl>
                  <div className="relative">
                    {currencySymbol ? (
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        {currencySymbol}
                      </span>
                    ) : null}
                    <Input
                      ref={field.ref}
                      name={field.name}
                      inputMode="decimal"
                      placeholder="e.g. 9.99"
                      value={priceText}
                      aria-required={requirePrice || undefined}
                      onChange={(e) => {
                        const normalized = normalizeMoneyInput(
                          e.currentTarget.value,
                        )
                        setEditingPrice(normalized)
                        form.clearErrors(field.name)
                        setCentsFromPriceText(normalized, { validate: false })
                      }}
                      onBlur={() => {
                        const normalized = normalizeMoneyInput(priceText)
                        setEditingPrice(null)
                        setCentsFromPriceText(normalized, { validate: true })
                        field.onBlur()
                      }}
                      className={currencySymbol ? "pl-7" : undefined}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="currencyCode"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2">
                  Currency
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        className={INFO_TRIGGER_CLASS}
                        aria-label="Currency help"
                      >
                        <Info className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" sideOffset={6}>
                      Used to format the price and display the right symbol.
                    </TooltipContent>
                  </Tooltip>
                </FormLabel>
                <FormControl>
                  <SearchableSelect
                    value={(field.value as string) ?? ""}
                    onValueChange={(v) => {
                      const next = v.toUpperCase()
                      field.onChange(next)
                      if (priceText.trim().length) {
                        setCentsFromPriceText(priceText, { validate: false })
                      }
                    }}
                    options={currencyOptions}
                    placeholder="Select currency"
                    title="Choose a currency"
                    description="Search by code or name."
                    searchPlaceholder="Search currencies…"
                    emptyText="No currencies match your search."
                    className={PRODUCT_WIZARD_DROPDOWN_TRIGGER_CLASS}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      )}
      {rightOfPricing ? (
        <div className="space-y-3 pt-6">{rightOfPricing}</div>
      ) : null}
    </DraftFormSection>
  )
}
