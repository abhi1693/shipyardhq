export const CURRENCIES = [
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
] as const

// All listings, including prices displayed as whole yen and won, store cents.
export const MAX_PRICE_CENTS = 2_147_483_647
export function wholeCurrency(code?: string | null) {
  return code === "JPY" || code === "KRW"
}

export function parsePrice(raw: string, currency?: string | null) {
  const value = raw.trim().replace(",", ".")
  if (!value) return undefined
  if (!/^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(value)) return NaN
  const [integer, fraction = ""] = value.split(".")
  const cents = Number(integer) * 100 + Number(fraction.padEnd(2, "0"))
  if (wholeCurrency(currency) && cents % 100 !== 0) return NaN
  return cents
}

export function priceInputError(
  value: number | undefined,
  currency?: string | null,
) {
  if (value === undefined) return
  if (!Number.isFinite(value))
    return wholeCurrency(currency)
      ? "Enter a positive whole amount."
      : "Enter a positive amount with up to two decimal places."
  if (value <= 0 || value > MAX_PRICE_CENTS)
    return "Enter an amount above zero and below 21,474,836.48."
}
