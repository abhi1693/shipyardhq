"use client"

import { useState, type ReactNode } from "react"
import clsx from "clsx"
import { Button } from "@/components/atoms/button"
import { PlanComparison } from "@/components/molecules/PlanComparison"
import { PricingCard } from "@/components/molecules/PricingCard"
import type { PublicPlan } from "@/actions/public/plans/actions"
import { MEMBER_PRODUCTS_PATH } from "@/lib/routes"
import {
  getPricingPlanBenefits,
  getPricingPlanCtaLabel,
  getPricingPlanDescription,
  resolveInitialPricingPlanType,
  resolveRecommendedPlanId,
  selectPricingOfferPlans,
} from "@/lib/pricing/offer"

const PLAN_TYPE_OPTIONS = [
  { value: "one_time_price", label: "One-time" },
  { value: "recurring_price", label: "Subscription" },
] as const

type PricingTableProps = {
  plans: PublicPlan[]
  renderPlanCTA?: (plan: PublicPlan) => ReactNode
  disableSectionWrapper?: boolean
  showTypeToggle?: boolean
  cardVariant?: "default" | "placement"
}

export function PricingTable({
  plans,
  renderPlanCTA,
  disableSectionWrapper = false,
  showTypeToggle = false,
  cardVariant = "default",
}: PricingTableProps) {
  const options = PLAN_TYPE_OPTIONS.filter(({ value }) =>
    plans.some((plan) => plan.price > 0 && plan.type === value),
  )
  const [selection, setSelection] = useState(() =>
    resolveInitialPricingPlanType(plans),
  )
  const type = options.some(({ value }) => value === selection)
    ? selection
    : resolveInitialPricingPlanType(plans)
  const displayPlans = showTypeToggle
    ? selectPricingOfferPlans(plans, type)
    : plans
  const recommended = resolveRecommendedPlanId(displayPlans)
  const offers = displayPlans.map((plan) => ({
    plan,
    benefits: getPricingPlanBenefits(plan),
  }))
  const placement = cardVariant === "placement"
  const toggle = showTypeToggle && options.length > 1 && (
    <div role="group" aria-label="Billing" className="plan-switch">
      {options.map(({ value, label }) => (
        <Button
          key={value}
          type="button"
          variant="ghost"
          size="sm"
          aria-pressed={value === type}
          onClick={() => setSelection(value)}
        >
          {label}
        </Button>
      ))}
    </div>
  )
  const content = (
    <div className={placement ? "" : "mx-auto max-w-6xl px-4"}>
      {placement ? (
        <header className="pricing-section-head">
          <div>
            <h2>Launch plans</h2>
            <p>
              {type === "recurring_price"
                ? "Subscriptions renew until you cancel."
                : "Pay once for a boost. Your listing stays when the placement ends."}
            </p>
          </div>
          {toggle}
        </header>
      ) : (
        toggle
      )}
      <div
        className={
          placement
            ? "launch-plans"
            : clsx(
                "grid gap-6",
                displayPlans.length >= 2 && "sm:grid-cols-2",
                displayPlans.length >= 3 && "xl:grid-cols-3",
              )
        }
      >
        {offers.map(({ plan, benefits }) => {
          const paid = plan.price > 0
          const suffix =
            plan.priceSuffix ||
            (plan.type === "recurring_price" ? "recurring" : "one-time")
          return (
            <PricingCard
              key={plan.id}
              name={plan.name}
              description={getPricingPlanDescription(plan)}
              price={plan.price}
              priceSuffix={
                paid ? (placement ? suffix : `${suffix} / product`) : undefined
              }
              discount={plan.discount}
              isRecommended={paid && plan.id === recommended}
              offerItems={benefits}
              boostForDays={plan.boostForDays}
              ctaHref={
                placement && paid
                  ? plan.externalId
                    ? `${MEMBER_PRODUCTS_PATH}?planId=${encodeURIComponent(plan.id)}`
                    : null
                  : undefined
              }
              ctaLabel={
                placement
                  ? paid
                    ? `Choose ${plan.name}`
                    : "Submit for free"
                  : getPricingPlanCtaLabel(plan)
              }
              ctaSlot={renderPlanCTA?.(plan)}
              variant={cardVariant}
            />
          )
        })}
      </div>
      {placement && offers.length > 0 && <PlanComparison offers={offers} />}
      {!displayPlans.length && <p>No launch plans are currently available.</p>}
    </div>
  )
  return disableSectionWrapper ? (
    content
  ) : (
    <section className="py-12">{content}</section>
  )
}
