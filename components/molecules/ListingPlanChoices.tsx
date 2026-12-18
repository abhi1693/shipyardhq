import { useId } from "react"
import { Check } from "lucide-react"
import type { PublicPlan } from "@/actions/public/plans/actions"
import { Radio } from "@/components/atoms/radio"
import {
  comparisonBase,
  planRate,
  planTerm,
  upgradeBenefits,
} from "@/lib/pricing/upgrade"

function Benefits({ items }: { items: string[] }) {
  return (
    <span className="upgrade-benefits">
      {items.map((item) => (
        <span
          key={item}
          className="flex gap-2 text-[13px] leading-5 text-[#405c53]"
        >
          <Check
            size={15}
            className="mt-0.5 shrink-0 text-[#297259]"
            aria-hidden
          />
          {item}
        </span>
      ))}
    </span>
  )
}

export function ListingPlanChoices({
  options,
  active,
  currentId,
  locked,
  onSelect,
}: {
  options: PublicPlan[]
  active?: PublicPlan
  currentId?: string
  locked: boolean
  onSelect: (id: string) => void
}) {
  // A late streamed copy must not uncheck a plan already selected on screen.
  const group = useId()
  if (locked && active)
    return (
      <section className="member-panel p-5">
        <h2 className="mb-3">Included with {active.name}</h2>
        <Benefits items={upgradeBenefits(active)} />
      </section>
    )
  return (
    <fieldset className="upgrade-plans" data-count={options.length}>
      <legend className="sr-only">Choose a listing plan</legend>
      {options.map((plan) => {
        const selected = active?.id === plan.id
        const baseline = comparisonBase(plan, options)
        const current = currentId === plan.id
        const benefits = upgradeBenefits(plan, baseline)
        const description = group + "-offer-" + plan.id
        return (
          <label key={plan.id} className="upgrade-choice">
            <span className="flex min-w-0 items-center gap-2 text-base font-semibold wrap-anywhere">
              <Radio
                name={group + "-launch-plan"}
                value={plan.id}
                checked={selected}
                onChange={() => onSelect(plan.id)}
                aria-label={plan.name}
                aria-describedby={description}
              />
              {plan.name}
            </span>
            <span id={description} className="upgrade-offer-details">
              <span className="upgrade-rate">
                <strong className="text-2xl tracking-tight">
                  {plan.price ? planRate(plan) : "$0"}
                </strong>
                <span className="text-xs text-[#526964]">
                  {!plan.price
                    ? "forever"
                    : plan.type === "one_time_price"
                      ? "for " + planTerm(plan)
                      : planTerm(plan)}
                </span>
              </span>
              <span className="upgrade-offer-copy">
                <span className="block text-[13px] font-semibold">
                  {current
                    ? "Current plan"
                    : baseline
                      ? "Everything in " + baseline.name + ", plus"
                      : plan.price
                        ? "Included"
                        : "No payment required"}
                </span>
                <Benefits items={benefits} />
              </span>
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
