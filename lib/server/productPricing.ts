import { parsePrice, priceInputError } from "@/lib/productWizard/price"
import type { PRICING_MODELS } from "@/lib/productWizard/constants"

const symbols: Record<string, string> = {
  $: "USD",
  US$: "USD",
  C$: "CAD",
  CA$: "CAD",
  A$: "AUD",
  AU$: "AUD",
  NZ$: "NZD",
  S$: "SGD",
  HK$: "HKD",
  R$: "BRL",
  "€": "EUR",
  "£": "GBP",
  "¥": "JPY",
  "￥": "JPY",
  "₹": "INR",
  "₩": "KRW",
}
const codes = Intl.supportedValuesOf("currency").join("|")
const currency = String.raw`(?:\b(?:${codes})\b|(?:US|CA?|AU?|NZ|S|HK|R)?\$|[€£¥￥₹₩])`
const amount = String.raw`\d{1,9}(?:[.,\u202f\u00a0]\d{1,3}){0,3}(?!\d)`
const price = new RegExp(
  `(${currency})\\s*(${amount})|(${amount})\\s*(${currency})`,
  "gi",
)
const recurring =
  /(?:\/\s*(?:mo|month|yr|year|week|day)s?\b|\b(?:subscription|monthly|annually|yearly|weekly|per (?:month|year|week|day)|billed)\b)/i
const once =
  /\b(?:lifetime|one[- ]time|buy once|pay once|perpetual|single purchase)\b/i
const custom =
  /\b(?:contact sales|custom pricing|request (?:a )?quote|pay as you go|usage.based)\b/i
const free =
  /\bfree\b(?![- ](?:trial|for \d|shipping|demo|consultation|credits|days?|months?))/i

function money(raw: string, code: string) {
  const value = raw.replace(/[\u00a0\u202f]/g, "")
  const decimal = value.match(/[.,]\d{1,2}$/)?.[0]
  const whole = decimal ? value.slice(0, -decimal.length) : value
  if (!/^\d+$|^\d{1,3}(?:[.,]\d{3})+$/.test(whole)) return
  const cents = parsePrice(whole.replace(/[.,]/g, "") + (decimal ?? ""), code)
  if (cents && !priceInputError(cents, code)) return cents
}

export function pricingSignals(texts: (string | null | undefined)[]) {
  const prices: {
    ref: string
    amount: string
    context: string
    startingPriceCents: number
    currencyCode: string
  }[] = []
  const hints = new Set<string>()
  for (const source of texts) {
    if (!source) continue
    const text = source.slice(0, 12000)
    for (const line of text.split(/\n/)) {
      if (
        hints.size < 6 &&
        (free.test(line) ||
          recurring.test(line) ||
          once.test(line) ||
          custom.test(line) ||
          /free trial|freemium/i.test(line))
      )
        hints.add(line.trim().slice(0, 140))
    }
    for (const match of text.matchAll(price)) {
      if (prices.length >= 8) break
      const unit = (match[1] ?? match[4]).toUpperCase()
      const explicit =
        unit === "$"
          ? (text
              .slice(0, match.index)
              .match(/\b(USD|CAD|AUD|NZD|SGD|HKD)\s*$/i)?.[1] ??
            text
              .slice(match.index + match[0].length)
              .match(/^\s*(USD|CAD|AUD|NZD|SGD|HKD)\b/i)?.[1])
          : undefined
      const currencyCode = explicit?.toUpperCase() ?? symbols[unit] ?? unit
      const raw = match[2] ?? match[3]
      const startingPriceCents = money(raw, currencyCode)
      if (!startingPriceCents) continue
      const context = text
        .slice(
          Math.max(0, match.index - 50),
          match.index + match[0].length + 60,
        )
        .trim()
      if (
        prices.some(
          (p) =>
            p.context === context &&
            p.startingPriceCents === startingPriceCents &&
            p.currencyCode === currencyCode,
        )
      )
        continue
      prices.push({
        ref: `p${prices.length + 1}`,
        amount: match[0],
        context,
        startingPriceCents,
        currencyCode,
      })
    }
  }
  return { hints: [...hints], prices }
}

type Model = (typeof PRICING_MODELS)[number]
export function resolvePricing(
  signals: ReturnType<typeof pricingSignals>,
  model: Model | null,
  ref: string | null,
) {
  const selected = signals.prices.find((p) => p.ref === ref)
  const evidence = [
    ...signals.hints,
    ...signals.prices.map((p) => p.context),
  ].join("\n")
  const hasFree =
    free.test(
      evidence.replace(/\b\d+[- ]day free trial\b|\b\d+ days? free\b/gi, ""),
    ) || /\bfreemium\b/i.test(evidence)
  const paid = signals.prices.length > 0
  if (!model || !evidence) return {}
  if (model === "custom")
    return custom.test(evidence) ? { pricingModel: model } : {}
  if (model === "free" || model === "freemium") {
    if (!hasFree) return {}
    if (model === "free") return { pricingModel: model }
    if (!paid)
      return /\b(?:freemium|paid (?:plan|tier)|premium|upgrade)\b/i.test(
        evidence,
      )
        ? { pricingModel: model }
        : {}
  }
  if (model === "subscription" && !recurring.test(evidence)) return {}
  if (model === "one_time" && !once.test(evidence)) return {}
  if (!selected) return model === "freemium" ? { pricingModel: model } : {}
  return {
    pricingModel: model,
    startingPriceCents: selected.startingPriceCents,
    currencyCode: selected.currencyCode,
  }
}
