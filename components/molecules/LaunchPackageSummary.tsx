import { X } from "lucide-react"
import type { PublicPlan } from "@/actions/public/plans/actions"
import type { PositionGroup } from "@/lib/pricing/positions"
import {
  formatPricingOfferPrice,
  getDiscountedPriceCents,
} from "@/lib/pricing/offer"
import { planRate, planTerm } from "@/lib/pricing/upgrade"

type Extra = {
  plan: PublicPlan
  positions: string[]
  options: PositionGroup[]
}

function term(plan: PublicPlan) {
  return (
    (plan.type === "recurring_price" ? "Renews " : "One payment for ") +
    planTerm(plan)
  )
}

function positionLabel(group: PositionGroup, label: string) {
  if (group.key === "weekly") return "Weekly card " + label.split(" · ")[0]
  if (group.key === "partner") return label.replace("After ", "After product ")
  return label
}

export function LaunchPackageSummary({
  plan,
  current,
  groups,
  chosen,
  extras,
  remove,
  total,
  comparing,
}: {
  plan: PublicPlan
  current?: string
  groups: PositionGroup[]
  chosen: string[]
  extras: Extra[]
  remove: (extra: Extra) => void
  total: number
  comparing: boolean
}) {
  const pending = extras.some((extra) => !extra.positions.length)
  const paid = !current && plan.price > 0
  return (
    <section aria-label="Your package" className="space-y-3 text-sm">
      <h2>Your package</h2>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <strong>{plan.name} listing</strong>
          <span className="font-medium tabular-nums">
            {paid ? planRate(plan) : current ? "Current plan" : "$0"}
          </span>
        </div>
        <p className="text-xs text-[#526964]">
          {current ||
            (paid
              ? term(plan)
              : extras.length
                ? "No listing fee"
                : "No payment required.")}
        </p>
        {groups.map((group) => {
          const pick = group.options.find((o) => chosen.includes(o.id))
          return (
            <div
              key={group.key}
              className="mt-2 flex items-baseline justify-between gap-2 text-xs text-[#245c4c]"
            >
              {current ? (
                group.title
              ) : (
                <a
                  className="underline underline-offset-2"
                  href="#choose-positions"
                >
                  {pick
                    ? positionLabel(group, pick.label)
                    : "Choose " + group.title.toLowerCase()}
                </a>
              )}
              <span className="font-medium">Included</span>
            </div>
          )
        })}
      </div>
      {extras.length > 0 && (
        <ul className="divide-y border-y">
          {extras.map((extra) => {
            const { plan, positions, options } = extra
            const labels = options.flatMap((g) =>
              g.options
                .filter((o) => positions.includes(o.id))
                .map((o) => positionLabel(g, o.label)),
            )
            return (
              <li key={plan.id} className="py-3">
                <div className="flex justify-between gap-2 font-semibold">
                  <a href={"#extra-" + plan.id} className="hover:underline">
                    {plan.name}
                    {positions.length > 1 ? " × " + positions.length : ""}
                  </a>
                  <span className="shrink-0 tabular-nums">
                    {positions.length
                      ? formatPricingOfferPrice(
                          getDiscountedPriceCents(plan) * positions.length,
                        )
                      : "—"}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-xs text-[#526964]">
                    <p>{term(plan)}</p>
                    <a
                      href={"#extra-" + plan.id}
                      className="block wrap-anywhere text-[#245c4c] underline underline-offset-2"
                    >
                      {labels.join(" · ") || "Choose a spot"}
                    </a>
                  </div>
                  <button
                    type="button"
                    className="flex size-8 shrink-0 items-center justify-center rounded text-[#526964] hover:bg-[#edf4ef]"
                    aria-label={"Remove " + plan.name}
                    onClick={() => remove(extra)}
                  >
                    <X size={15} aria-hidden />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {(paid || extras.length > 0) && (
        <div
          aria-live="polite"
          className="flex items-center justify-between gap-2"
        >
          <span>
            {pending
              ? "Subtotal so far"
              : comparing
                ? "Selection total"
                : "Due today"}
          </span>
          <strong className="text-lg tabular-nums">
            {formatPricingOfferPrice(total)}
          </strong>
        </div>
      )}
    </section>
  )
}
