import { cache } from "react"
import { getPricingModelMeta } from "@/lib/pricing/models"

const currencyFormatter = cache(
  (currency: string) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
      trailingZeroDisplay: "stripIfInteger",
    }),
)

export function ProductPrice({
  product,
  className,
}: {
  product: {
    pricingModel?: string | null
    startingPriceCents?: number | null
    currencyCode?: string | null
  }
  className?: string
}) {
  const { pricingModel, startingPriceCents, currencyCode } = product
  const model =
    pricingModel === "custom"
      ? "Custom pricing"
      : getPricingModelMeta(pricingModel)?.label
  if (!model) return null

  const currency = currencyCode?.trim().toUpperCase()
  const hasFreeEntry =
    pricingModel === "free" ||
    (pricingModel === "freemium" && startingPriceCents === 0)
  const hasAmount =
    typeof startingPriceCents === "number" &&
    Number.isSafeInteger(startingPriceCents) &&
    startingPriceCents >= 0
  const amount =
    !hasFreeEntry && hasAmount && currency && /^[A-Z]{3}$/.test(currency)
      ? currencyFormatter(currency).format(startingPriceCents / 100)
      : null

  return (
    <span className={className}>
      {amount ? (
        <>
          <span>
            <small>From</small> {amount}
          </span>{" "}
          <small>{model}</small>
        </>
      ) : (
        model
      )}
    </span>
  )
}
