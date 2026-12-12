import { Check } from "lucide-react"
import {
  PRODUCT_DRAFT_STEPS,
  PRODUCT_DRAFT_STEP_META,
  type ProductDraftStep,
} from "@/lib/productWizard/draft"

export function ProductStepNav({
  step,
  disabled,
  onSelect,
  title,
}: {
  step: ProductDraftStep
  disabled: boolean
  onSelect: (step: ProductDraftStep) => void
  title: string
}) {
  const index = PRODUCT_DRAFT_STEPS.indexOf(step)
  return (
    <header>
      <div className="member-heading">
        <div>
          <h1>{title}</h1>
          <p>
            Step {index + 1} of {PRODUCT_DRAFT_STEPS.length} ·{" "}
            {PRODUCT_DRAFT_STEP_META[step].label}
          </p>
        </div>
      </div>
      <nav
        className="member-panel grid grid-cols-5 gap-1 p-2"
        aria-label="Product setup"
      >
        {PRODUCT_DRAFT_STEPS.map((key, i) => (
          <button
            type="button"
            key={key}
            disabled={disabled}
            aria-current={step === key ? "step" : undefined}
            aria-label={PRODUCT_DRAFT_STEP_META[key].label}
            title={PRODUCT_DRAFT_STEP_META[key].label}
            onClick={() => {
              if (step !== key) onSelect(key)
            }}
            className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg px-1 py-2 text-sm font-medium text-[#526964] hover:bg-[#f3f8f5] disabled:cursor-wait aria-[current=step]:bg-[#e7f2eb] aria-[current=step]:text-[#205643] xl:flex-row"
          >
            <span
              className={
                i <= index
                  ? "grid size-6 shrink-0 place-content-center rounded-full bg-[#245c4c] text-xs text-white"
                  : "grid size-6 shrink-0 place-content-center rounded-full border text-xs"
              }
            >
              {i < index ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
            <span className="hidden max-w-full truncate lg:block">
              {PRODUCT_DRAFT_STEP_META[key].label}
            </span>
          </button>
        ))}
      </nav>
    </header>
  )
}
