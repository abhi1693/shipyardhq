import { expect, it } from "vitest"
import {
  MAX_PRICE_CENTS,
  parsePrice,
  priceInputError,
} from "@/lib/productWizard/price"

it.each([
  ["12.34", 1234],
  [".09", 9],
  ["7,5", 750],
  [" 7 ", 700],
  ["10.10", 1010],
  ["0.29", 29],
  ["", undefined],
  ["21474836.47", MAX_PRICE_CENTS],
] as const)("reads %s without decimal rounding errors", (amount, cents) => {
  expect(parsePrice(amount, "USD")).toBe(cents)
  expect(priceInputError(cents, "USD")).toBeUndefined()
})
it.each([
  "-9",
  "1.239",
  "$2",
  "0",
  "0.00",
  "1,250.00",
  "1e3",
  "21474836.48",
  "9.9.9",
])("reports invalid input %s without reinterpreting it", (amount) => {
  expect(priceInputError(parsePrice(amount, "USD"), "USD")).toBeTruthy()
})
it.each(["JPY", "KRW"])("only accepts whole amounts for %s", (currency) => {
  expect(parsePrice("1300", currency)).toBe(130000)
  expect(priceInputError(parsePrice("99.90", currency), currency)).toMatch(
    /whole amount/,
  )
})
