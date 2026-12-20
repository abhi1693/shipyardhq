"use client"
import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { maxQuantity, titles, type Sku } from "@/lib/commerce/catalog"
export function ServiceQuantity({
  sku,
  value,
  change,
  disabled,
}: {
  sku: Sku
  value: number
  disabled?: boolean
  change: (qty: number) => void
}) {
  return (
    <div className="service-qty">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={"Remove one " + titles[sku]}
        disabled={disabled || value <= 1}
        onClick={() => change(value - 1)}
      >
        <Minus aria-hidden />
      </Button>
      <span aria-live="polite">{value}</span>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={"Add one " + titles[sku]}
        disabled={disabled || value >= maxQuantity(sku)}
        onClick={() => change(value + 1)}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  )
}
