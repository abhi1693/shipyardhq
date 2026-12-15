import { Button } from "@/components/atoms/button"
import { InlineSelect } from "@/components/molecules/InlineSelect"
import {
  Images,
  FileText,
  CircleDollarSign,
  ShieldCheck,
  Link2,
} from "lucide-react"
import {
  PRODUCT_DRAFT_STEP_LABELS,
  type ProductDraftStep,
} from "@/lib/productWizard/draft"

const sections = [
  ["configuration", FileText],
  ["assets", Images],
  ["commercial", CircleDollarSign],
  ["positioning", Link2],
  ["validation", ShieldCheck],
] as const

export function ProductStepNav({
  step,
  disabled,
  onSelect,
  changed,
}: {
  step: ProductDraftStep
  disabled: boolean
  onSelect: (section: ProductDraftStep) => void
  changed: Set<ProductDraftStep>
}) {
  return (
    <nav aria-label="Listing sections" className="min-w-0 flex-1">
      <InlineSelect
        value={step}
        disabled={disabled}
        ariaLabel="Listing section"
        onValueChange={(value) => onSelect(value as ProductDraftStep)}
        triggerClassName="w-full bg-white text-sm font-medium shadow-none data-[size=default]:h-10 min-[1120px]:hidden"
        options={sections.map(([key]) => ({
          value: key,
          label:
            PRODUCT_DRAFT_STEP_LABELS[key] + (changed.has(key) ? " •" : ""),
        }))}
      />
      <div className="hidden items-center gap-1 min-[1120px]:flex">
        {sections.map(([key, Icon]) => (
          <Button
            variant="ghost"
            key={key}
            disabled={disabled}
            aria-current={key === step ? "page" : undefined}
            type="button"
            className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-[#49635b] hover:bg-[#f3f7f5] aria-[current=page]:bg-[#e4f2e9] aria-[current=page]:font-semibold aria-[current=page]:text-primary"
            onClick={() => onSelect(key)}
          >
            <Icon size={16} aria-hidden />
            {PRODUCT_DRAFT_STEP_LABELS[key]}
            {changed.has(key) && (
              <span className="size-1.5 rounded-full bg-[#a86508]">
                <span className="sr-only">Unsaved</span>
              </span>
            )}
          </Button>
        ))}
      </div>
    </nav>
  )
}
