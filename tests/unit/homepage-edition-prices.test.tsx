import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { EditionPrice } from "@/components/templates/public/homepage/LaunchEdition"

describe("weekly product prices", () => {
  it.each([
    ["free", 900, "USD", "Free"],
    ["one_time", 2400, "USD", "From $24 One-time"],
    ["subscription", 1250, "eur", "From €12.50 Subscription"],
    ["subscription", null, "USD", "Subscription"],
    ["one_time", 900, null, "One-time"],
    ["one_time", 900, "invalid", "One-time"],
    ["freemium", 0, "USD", "Freemium"],
    ["freemium", 799, "GBP", "From £7.99 Freemium"],
    ["custom", null, null, "Custom pricing"],
  ] as const)(
    "displays %s with amount %s and currency %s",
    (pricingModel, startingPriceCents, currencyCode, expected) => {
      const html = renderToStaticMarkup(
        <EditionPrice
          product={{ pricingModel, startingPriceCents, currencyCode }}
        />,
      )
      const element = document.createElement("div")
      element.innerHTML = html
      expect(element.textContent).toBe(expected)
    },
  )
})
