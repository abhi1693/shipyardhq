"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  Check,
  CalendarDays,
  Layers,
  Tags,
  ShieldCheck,
} from "lucide-react"
import { toast } from "sonner"
import type { PublicPlan } from "@/actions/public/plans/actions"
import { createBillingPortalAction } from "@/actions/member/billing/portal"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { Checkbox } from "@/components/atoms/checkbox"
import { Radio } from "@/components/atoms/radio"
import { LaunchPackageSummary } from "@/components/molecules/LaunchPackageSummary"
import { SponsorPositionPicker } from "@/components/molecules/SponsorPositionPicker"
import {
  positionScope,
  positionGroups,
  type PlacementTargets,
} from "@/lib/pricing/positions"
import type { occupiedPositions } from "@/lib/server/placementReservations"
import { PlanCheckoutForm } from "@/components/molecules/PlanCheckoutForm"
import ProductBadgeCelebrationDialog from "@/components/molecules/ProductBadgeCelebrationDialog"
import {
  comparisonBase,
  launchOptions,
  planRate,
  planTerm,
  sponsorOptions,
  upgradeBenefits,
} from "@/lib/pricing/upgrade"
import {
  getPricingPlanBenefits,
  formatPricingOfferPrice,
  getDiscountedPriceCents,
  resolveInitialPricingPlanType,
} from "@/lib/pricing/offer"
import { isStandalonePlacementPlan, placementSlug } from "@/lib/constants"
import { ANALYTICS_PATH, BROWSE_PATH, HOME_PATH } from "@/lib/routes"

type Product = {
  id: string
  name: string
  logo: string
  tagline: string
  category: string
  keywords: string[]
  status: string
}
type Props = {
  remaining?: string[]
  activeExtras?: string[]
  categories?: PlacementTargets["categories"]
  inventory?: Awaited<ReturnType<typeof occupiedPositions>>

  product: Product
  plans: PublicPlan[]
  requestedId?: string
  currentPlan: PublicPlan | null
  checkoutAttemptId: string
  redirectPath: string
  errorRedirectPath: string
  productPublicPath: string
  subscriptionLocked: boolean
  assignedAt: string | null
  boostEndsAt: string | null
  traffic: { visits: number; period: string } | null
}

function Benefits({ items }: { items: string[] }) {
  return (
    <span className="grid gap-2">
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

function PlanChoice({
  plan,
  baseline,
  current,
  selected,
  choose,
}: {
  plan: PublicPlan
  baseline?: PublicPlan
  current: boolean
  selected: boolean
  choose: () => void
}) {
  const extras = upgradeBenefits(plan, baseline)
  const purpose = plan.features.some(
    (f) => f.enabled && f.key === "partnerSpotlight",
  )
    ? "Reach buyers across Shipyard"
    : plan.features.some((f) => f.enabled && f.key === "sponsoredProducts")
      ? "Stand out in the launch feed"
      : plan.price
        ? "Promote your product"
        : "Get listed in the directory"
  return (
    <label className="upgrade-choice">
      <span className="flex items-center justify-between gap-2 text-base font-semibold">
        {plan.name}
        <Radio
          name="launch-plan"
          value={plan.id}
          checked={selected}
          onClick={selected ? choose : undefined}
          onChange={choose}
          aria-label={plan.name}
        />
      </span>
      <span className="text-[13px] text-[#526964]">{purpose}</span>
      <span className="flex flex-wrap items-baseline gap-x-1.5">
        <strong className="text-2xl tracking-tight">
          {plan.price ? planRate(plan) : "$0"}
        </strong>
        <span className="text-xs text-[#526964]">
          {plan.price ? planTerm(plan) : "forever"}
        </span>
      </span>
      <span className="block border-t border-[#dbe5df] pt-3 text-[13px] font-semibold">
        {current
          ? "Current plan"
          : baseline
            ? `Everything in ${baseline.name}, plus`
            : plan.price
              ? "Included placements"
              : "Start with a listing"}
      </span>
      <Benefits items={extras} />
      <span className="upgrade-select">
        {selected ? (
          <>
            <Check size={15} />
            Selected
          </>
        ) : (
          `Select ${plan.name}`
        )}
      </span>
    </label>
  )
}

type Slot = ReturnType<typeof sponsorOptions>[number]
function Placement({
  slot,
  status,
  selected,
  choose,
  product,
}: {
  status?: string
  slot: Slot
  selected?: PublicPlan
  choose?: (id: string) => void
  product: Product
}) {
  const { kind, title, plan, details } = slot
  const Icon =
    kind === "weekly" ? CalendarDays : kind === "category" ? Layers : Tags
  const name = kind === "partner" ? `Featured partner · ${title}` : title
  const copy = (
    <>
      {kind !== "partner" && (
        <span className="upgrade-icon">
          <Icon size={17} aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {kind !== "partner" && (
          <span className="block text-[13px] text-[#526964]">
            {kind === "category" && product.category
              ? `Reach people browsing ${product.category} with a sidebar card.`
              : kind === "tag" && product.keywords.length
                ? `Show up alongside products tagged “${product.keywords[0]}” or another matching keyword.`
                : details}
          </span>
        )}
      </span>
      {status ? (
        <span className="text-xs font-semibold text-[#245c4c]">{status}</span>
      ) : (
        plan && (
          <span className="upgrade-price">
            <strong>{planRate(plan)}</strong>
            <span className="text-xs text-[#526964]">{planTerm(plan)}</span>
          </span>
        )
      )}
    </>
  )
  if (!plan || plan.price <= 0 || !choose)
    return <div className="upgrade-slot">{copy}</div>
  return (
    <label className="upgrade-slot cursor-pointer">
      {copy}
      <Checkbox
        aria-label={name}
        checked={selected?.id === plan.id}
        onCheckedChange={() => choose(plan.id)}
      />
    </label>
  )
}

type Line = { plan: PublicPlan; positions: string[]; quantity: number }
function toggle(values: string[], id: string) {
  return values.includes(id) ? values.filter((v) => v !== id) : [...values, id]
}
function BasketCheckout({
  lines,
  context,
  held,
}: {
  lines: Line[]
  context: React.ComponentProps<typeof PlanCheckoutForm>["context"]
  held: boolean
}) {
  const recurring = lines.some((l) => l.plan.type === "recurring_price")
  return (
    <PlanCheckoutForm context={context}>
      {lines.map((l) => (
        <input type="hidden" key={l.plan.id} name="planId" value={l.plan.id} />
      ))}
      {lines
        .flatMap((l) => l.positions)
        .map((id) => (
          <input type="hidden" key={id} name="position" value={id} />
        ))}
      <button type="submit" className="member-primary w-full">
        {held
          ? "Resume checkout"
          : recurring
            ? "Continue to subscription"
            : "Continue to checkout"}
      </button>
    </PlanCheckoutForm>
  )
}

function date(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value))
}

export function ProductUpgradeProvisioning({
  plans,
  remaining = [],
  activeExtras = [],
  categories = [],
  inventory = { taken: [], own: [] },
  product,
  requestedId,
  currentPlan,
  traffic,
  checkoutAttemptId,
  redirectPath,
  errorRedirectPath,
  productPublicPath,
  subscriptionLocked,
  assignedAt,
  boostEndsAt,
}: Props) {
  const [pending, startPortal] = useTransition()
  const [badge, setBadge] = useState(false)
  const locked =
    !!currentPlan && currentPlan.price > 0 && !currentPlan.isDefault
  const published = product.status === "published"
  const allSlots = (["one_time_price", "recurring_price"] as const).flatMap(
    (mode) => sponsorOptions(plans.filter((p) => p.type === mode)),
  )
  const launch = plans.filter(
    (plan) =>
      !isStandalonePlacementPlan(plan.slug) &&
      !!plan.externalId &&
      plan.price > 0,
  )
  const heldRows = inventory.own.filter((r) => !r.grantId)
  const hold = heldRows[0]
  const requestedExtra = allSlots.find(
    (s) => s.plan && s.plan.id === requestedId,
  )
  const resumed = allSlots.flatMap(({ plan }) =>
    plan &&
    plan.type === "one_time_price" &&
    positionGroups(
      plan.slug,
      plan.features.filter((f) => f.enabled).map((f) => f.key),
      { categories, keywords: product.keywords },
    ).some((g) => g.options.some((o) => remaining.includes(o.id)))
      ? [plan.id]
      : [],
  )
  const initialId = hold
    ? (launch.find((p) => p.id === hold.baseId)?.id ??
      plans.find((p) => p.isDefault)?.id)
    : requestedExtra || resumed.length
      ? plans.find((p) => p.isDefault)?.id
      : requestedId
  const requested = plans.find((p) => p.id === initialId)
  const [extras, setExtras] = useState<string[]>(() =>
    hold
      ? heldRows.map((r) => r.planId)
      : resumed.length
        ? resumed
        : requestedExtra?.plan
          ? [requestedExtra.plan.id]
          : [],
  )
  const [extraPicks, setExtraPicks] = useState<string[]>(() =>
    Array.from(
      new Map(
        (hold ? heldRows.map((r) => r.slot) : remaining).map((id) => [
          positionScope(id),
          id,
        ]),
      ).values(),
    ),
  )
  const heldPlan =
    plans.find((p) => p.id === hold?.baseId) ??
    plans.find((p) => p.id === hold?.planId)
  const mixedHold = heldRows.some((row) =>
    plans.some(
      (plan) => plan.id === row.planId && plan.type !== heldPlan?.type,
    ),
  )
  const available = [
    ...(locked ? [] : launch),
    ...allSlots.flatMap((s) => (s.plan && s.plan.price > 0 ? [s.plan] : [])),
  ]
  const initialType =
    heldPlan?.type ??
    requestedExtra?.plan?.type ??
    (resumed.length
      ? "one_time_price"
      : requested?.price
        ? requested.type
        : locked && available.some((p) => p.type === currentPlan.type)
          ? currentPlan.type
          : resolveInitialPricingPlanType(available))
  const [type, setType] = useState(initialType)
  const slots = allSlots.filter((slot) => slot.plan?.type === type)
  const options = launchOptions(plans, type)
  const [choice, choose] = useState(initialId)
  const heldPicks = Object.fromEntries(
    heldRows
      .filter((r) => r.planId === initialId)
      .map((r) => [r.slot.split(":")[0], r.slot]),
  )
  const [picks, setPicks] = useState<Record<string, string>>(heldPicks)
  function restoreCheckout() {
    choose(initialId)
    setType(initialType)
    setPicks(heldPicks)
    setExtras(heldRows.map((r) => r.planId))
    setExtraPicks(heldRows.map((r) => r.slot))
  }
  const selected =
    options.find((p) => p.id === choice) ??
    (published ? options.find((p) => p.price > 0) : null) ??
    options.find((p) => p.id === currentPlan?.id) ??
    options[0]
  const unavailable = !locked && !!choice && selected?.id !== choice
  const active = locked ? currentPlan : selected
  const isCurrent = published && currentPlan?.id === active?.id
  const title = active?.name
  const canToggle = new Set(available.map((p) => p.type)).size > 1

  function switchType(next: PublicPlan["type"]) {
    const corresponding = launchOptions(plans, next).find(
      (plan) => plan.name === selected?.name,
    )
    setType(next)
    choose(corresponding?.id)
  }
  function manage() {
    startPortal(async () => {
      try {
        const result = await createBillingPortalAction()
        if (result.link) window.location.assign(result.link)
        else toast.error(result.error || "Couldn’t open billing.")
      } catch {
        toast.error("Couldn’t open billing. Please try again.")
      }
    })
  }
  if (!active)
    return (
      <p className="member-panel p-5">
        Plans are unavailable right now.{" "}
        <Link className="member-link" href={redirectPath}>
          Return to your product
        </Link>
      </p>
    )

  const spotlight = active.features.some(
    (f) => f.enabled && f.key === "partnerSpotlight",
  )
  const priority = active.features.some(
    (f) => f.enabled && f.key === "priorityPlacement",
  )
  const sponsored = active.features.some(
    (f) => f.enabled && f.key === "sponsoredProducts",
  )
  const groups = positionGroups(
    active.slug,
    active.features.filter((f) => f.enabled).map((f) => f.key),
    { categories, keywords: product.keywords },
  )
  const extrasByKind = (
    ["weekly", "category", "tag", "partner"] as const
  ).flatMap((kind) => {
    if (groups.some((g) => g.key === kind)) return []
    const offers = slots.filter(
      (slot): slot is Slot & { plan: PublicPlan } =>
        slot.kind === kind && !!slot.plan && slot.plan.price > 0,
    )
    return offers.length ? [{ kind, offers }] : []
  })
  const taken = [
    ...inventory.taken,
    ...inventory.own.filter((r) => r.grantId).map((r) => r.slot),
  ]
  function alreadyActive({ plan, kind }: Slot & { plan: PublicPlan }) {
    return (
      plans.some(
        (p) =>
          activeExtras.includes(p.id) &&
          (p.id === plan.id ||
            ((kind === "weekly" || kind === "partner") &&
              placementSlug(p.slug) === placementSlug(plan.slug))),
      ) &&
      (plan.type === "recurring_price" ||
        kind === "weekly" ||
        kind === "partner")
    )
  }
  const selectedExtras = extrasByKind.flatMap(({ offers }) =>
    offers
      .filter((s) => extras.includes(s.plan.id) && !alreadyActive(s))
      .map(({ plan }) => {
        const options = positionGroups(
          plan.slug,
          plan.features.filter((f) => f.enabled).map((f) => f.key),
          { categories, keywords: product.keywords },
        )
        const positions = options.flatMap((g) =>
          g.options
            .filter((o) => extraPicks.includes(o.id) && !taken.includes(o.id))
            .map((o) => o.id),
        )
        return { plan, positions, quantity: positions.length, options }
      }),
  )
  function removeExtra({ plan, positions }: Pick<Line, "plan" | "positions">) {
    setExtras((prev) => prev.filter((id) => id !== plan.id))
    setExtraPicks((prev) => prev.filter((id) => !positions.includes(id)))
  }
  const chosen = groups.flatMap((g) =>
    g.options.filter(
      (o) =>
        !inventory.taken.includes(o.id) &&
        (locked
          ? inventory.own.some((r) => r.planId === active.id && r.slot === o.id)
          : o.id === picks[g.key]),
    ),
  )
  const missing = !locked && chosen.length !== groups.length
  const incomplete = selectedExtras.find((l) => !l.quantity)
  const lines: Line[] = [
    ...(!locked && !isCurrent && active.price
      ? [{ plan: active, quantity: 1, positions: chosen.map((o) => o.id) }]
      : []),
    ...selectedExtras,
  ]
  const comparing =
    !!hold &&
    (type !== initialType ||
      (!locked && active.id !== initialId) ||
      !!incomplete ||
      missing ||
      lines.reduce((count, line) => count + line.positions.length, 0) !==
        heldRows.length ||
      heldRows.some(
        (row) =>
          !lines.some(
            (line) =>
              line.plan.id === row.planId && line.positions.includes(row.slot),
          ),
      ))
  const processing =
    hold && ((locked && hold.baseId === active.id) || hold.partial)
  const restoreLink = comparing && !processing && !mixedHold && (
    <button
      type="button"
      className="member-link block text-left"
      onClick={restoreCheckout}
    >
      View previous checkout
    </button>
  )
  const total = lines.reduce(
    (sum, l) => sum + getDiscountedPriceCents(l.plan) * l.quantity,
    0,
  )
  const full =
    !locked &&
    groups.some(
      (g) =>
        g.options.length > 0 &&
        g.options.every((o) => inventory.taken.includes(o.id)),
    )
  const unconfigured = lines.some((l) => !l.plan.externalId?.trim())
  const picker = !locked && !unavailable && groups.length > 0 && (
    <SponsorPositionPicker
      groups={groups}
      taken={inventory.taken}
      values={chosen.map((o) => o.id)}
      onChange={(key, id) => setPicks((prev) => ({ ...prev, [key]: id }))}
      heading={"Included with " + active.name}
    />
  )
  const billingToggle = canToggle && (
    <div className="upgrade-toggle" role="group" aria-label="Billing type">
      {(["one_time_price", "recurring_price"] as const).map((t) => (
        <button key={t} aria-pressed={type === t} onClick={() => switchType(t)}>
          {t === "one_time_price" ? "One-time" : "Subscription"}
        </button>
      ))}
    </div>
  )
  const summary = unavailable ? (
    <aside
      className="member-panel upgrade-summary p-5"
      id="plan-summary"
      tabIndex={-1}
    >
      <h2>Choose another plan</h2>
      <p role="status" className="mt-2 text-sm text-[#526964]">
        The requested placement isn’t available for checkout.
      </p>
    </aside>
  ) : (
    <aside
      className="member-panel upgrade-summary"
      id="plan-summary"
      tabIndex={-1}
    >
      <div className="border-b bg-[#f2f7f4] p-4">
        <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#44635a]">
          Homepage preview
          {sponsored && (
            <span className="rounded border border-[#bed7c9] bg-white px-1.5 py-0.5 text-[11px]">
              Sponsored
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="size-11 shrink-0 overflow-hidden rounded-md border bg-white p-1">
            <ProductLogoImage
              src={product.logo}
              name={product.name}
              width={36}
              height={36}
              className="size-full object-contain"
              unoptimized
            />
          </div>
          <div className="min-w-0">
            <strong className="block wrap-anywhere">{product.name}</strong>
            <p className="line-clamp-2 text-[13px] text-[#526964]">
              {product.tagline}
            </p>
          </div>
        </div>
      </div>
      <div className="space-y-4 p-5">
        <LaunchPackageSummary
          plan={active}
          current={
            locked || isCurrent
              ? boostEndsAt
                ? "Active until " + date(boostEndsAt)
                : assignedAt
                  ? "Active since " + date(assignedAt)
                  : "Active"
              : undefined
          }
          groups={groups}
          chosen={chosen.map((o) => o.id)}
          extras={selectedExtras}
          remove={removeExtra}
          total={total}
          comparing={comparing}
        />
        {processing ? (
          <p role="status">
            Your payment is being processed. Refresh to check the remaining
            spots.
          </p>
        ) : mixedHold ? (
          <p role="status">
            Your previous checkout combined one-time and recurring charges.
            Finish it in the original payment window or wait for the hold to
            expire before starting a new checkout.
          </p>
        ) : comparing && !lines.length ? null : full ? (
          <p role="status">All positions for this placement are booked.</p>
        ) : unconfigured ? (
          <p role="status">Payment unavailable for a selected placement.</p>
        ) : missing ? (
          <a className="member-primary w-full" href="#choose-positions">
            Choose positions
          </a>
        ) : incomplete ? (
          <a
            className="member-primary w-full"
            href={"#extra-" + incomplete.plan.id}
          >
            Choose spots for {incomplete.plan.name}
          </a>
        ) : comparing ? (
          <p role="status" className="text-[#526964]">
            These changes can be purchased once your previous checkout expires.
          </p>
        ) : lines.length ? (
          <>
            <BasketCheckout
              lines={lines}
              context={{
                attemptId: checkoutAttemptId,
                productId: product.id,
                redirectPath,
                errorRedirectPath,
              }}
              held={!!hold}
            />
            <p className="text-xs text-[#526964]">
              {!hold &&
                lines.some((line) => line.positions.length > 0) &&
                "Checkout holds your spots for up to 25 hours. "}
              Taxes, if applicable, appear at checkout.
            </p>
          </>
        ) : null}
        {locked || isCurrent ? (
          <div className="space-y-3">
            <Link href={redirectPath} className="member-link block text-center">
              View product dashboard
            </Link>
          </div>
        ) : !lines.length ? (
          <PlanCheckoutForm
            context={{
              attemptId: checkoutAttemptId,
              productId: product.id,
              redirectPath,
              errorRedirectPath,
            }}
          >
            <input type="hidden" name="planId" value={active.id} />
            <button type="submit" className="member-primary w-full">
              Publish for free
            </button>
          </PlanCheckoutForm>
        ) : null}
        {restoreLink}
        {(subscriptionLocked ||
          plans.some(
            (p) => p.type === "recurring_price" && activeExtras.includes(p.id),
          )) && (
          <button
            type="button"
            className="member-link block"
            disabled={pending}
            onClick={manage}
          >
            {pending ? "Opening billing…" : "Manage subscription"}
          </button>
        )}
        {!active.price && (
          <button
            className="member-link flex w-full items-center gap-1.5 border-t border-[#d6e3db] pt-4"
            onClick={() => setBadge(true)}
          >
            <ShieldCheck size={15} />
            Get an optional listing badge
          </button>
        )}
      </div>
    </aside>
  )

  return (
    <div className="upgrade-page">
      <header className="member-heading">
        <div>
          <h1>
            {locked
              ? `${product.name} · Current plan`
              : published
                ? `Promote ${product.name}`
                : `Launch ${product.name}`}
          </h1>
          <p>
            {locked
              ? "Add sponsorships without changing your current plan."
              : "Choose a listing plan, then add the placements you want."}
          </p>
        </div>
        <Link href={redirectPath} className="member-link">
          Back to product
        </Link>
      </header>
      {remaining.length > 0 && !hold && (
        <p role="status" className="member-panel mb-4 p-4 text-sm">
          Review your remaining spots before paying.{" "}
          {remaining.some((id) => taken.includes(id)) &&
            "Some spots are no longer available."}
        </p>
      )}
      <div className="upgrade-layout">
        <div className="min-w-0 space-y-6">
          {locked ? (
            <section className="member-panel space-y-4 p-5">
              <h2>{"Included with " + active.name}</h2>
              <Benefits
                items={getPricingPlanBenefits(active).map((item) => item.label)}
              />
            </section>
          ) : (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>Listing plan</h2>
                {billingToggle}
              </div>
              <div className="upgrade-plans">
                {options.map((plan) => {
                  const baseline = comparisonBase(plan, options)
                  return (
                    <PlanChoice
                      key={plan.id}
                      plan={plan}
                      baseline={baseline}
                      current={published && currentPlan?.id === plan.id}
                      selected={!unavailable && active.id === plan.id}
                      choose={() => choose(plan.id)}
                    />
                  )
                })}
              </div>
            </section>
          )}
          {picker}
          {(extrasByKind.length > 0 || (locked && canToggle)) && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>
                  Sponsorship add-ons{" "}
                  <span className="ml-1 text-xs font-normal text-[#526964]">
                    Optional
                  </span>
                </h2>
                {locked && billingToggle}
              </div>
              <p className="text-sm text-[#526964]">
                {!extrasByKind.length
                  ? "No additional spots are available for this billing type."
                  : type === "recurring_price"
                    ? "Each add-on renews independently. You can cancel it without changing your listing."
                    : "Pay once per spot. Add-ons are available with Free, too."}
              </p>
              {extrasByKind.map(({ kind, offers }) => (
                <div key={kind} className="member-panel divide-y">
                  {kind === "partner" && (
                    <h3 className="px-4 py-3 font-semibold">
                      Featured partner rows
                    </h3>
                  )}
                  {offers.map((slot) => {
                    const plan = slot.plan
                    const selected = selectedExtras.find(
                      (l) => l.plan.id === plan.id,
                    )
                    const booked = inventory.own.filter(
                      (r) => r.planId === plan.id && r.grantId,
                    )
                    const placementActive = alreadyActive(slot)

                    return (
                      <div
                        key={plan.id}
                        id={"extra-" + plan.id}
                        className="scroll-mt-24"
                      >
                        <Placement
                          slot={slot}
                          product={product}
                          selected={selected?.plan}
                          status={placementActive ? "Active" : undefined}
                          choose={
                            placementActive
                              ? undefined
                              : (id) =>
                                  selected
                                    ? removeExtra(selected)
                                    : setExtras((prev) => [...prev, id])
                          }
                        />
                        {booked.length > 0 && (
                          <p className="px-4 pb-3 text-sm text-[#245c4c]">
                            {booked.length} active{" "}
                            {booked.length === 1 ? "spot" : "spots"}
                          </p>
                        )}
                        {selected && (
                          <div className="space-y-2 p-4">
                            <SponsorPositionPicker
                              groups={selected.options}
                              taken={taken}
                              values={selected.positions}
                              standalone
                              heading={
                                kind === "tag"
                                  ? "Choose tags"
                                  : kind === "category"
                                    ? "Choose categories"
                                    : kind === "weekly"
                                      ? "Choose one card"
                                      : "Choose one side"
                              }
                              onChange={(_, id) =>
                                setExtraPicks((prev) =>
                                  kind === "weekly" || kind === "partner"
                                    ? [
                                        ...prev.filter(
                                          (slot) =>
                                            positionScope(slot) !==
                                            positionScope(id),
                                        ),
                                        id,
                                      ]
                                    : toggle(prev, id),
                                )
                              }
                            />
                            <button
                              type="button"
                              className="member-link"
                              onClick={() => removeExtra(selected)}
                            >
                              Remove selection
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </section>
          )}
        </div>
        <div className="upgrade-side min-w-0 space-y-4">
          {summary}
          {!unavailable && (priority || spotlight) && (
            <div className="px-2 text-[13px] leading-5 text-[#526964]">
              <h3 className="mb-1 font-semibold text-[#182e33]">
                {spotlight
                  ? "Beyond the homepage"
                  : "When buyers compare tools"}
              </h3>
              <p>
                {spotlight
                  ? "Partner Spotlight can put your product on directory, leaderboard and product pages. Shared placements depend on availability."
                  : `Give ${product.name} priority when buyers browse matching products or look for alternatives. Check how many click through to your site.`}
              </p>
              <Link
                href={spotlight ? HOME_PATH : BROWSE_PATH}
                target="_blank"
                className="member-link mt-2 inline-flex items-center gap-1"
              >
                {spotlight ? "See the homepage" : "Explore Browse"}
                <ArrowUpRight size={14} />
              </Link>
            </div>
          )}
          <div className="px-2 text-[13px] leading-5 text-[#526964]">
            <div className="mb-1 flex items-center gap-2 font-semibold text-[#182e33]">
              <ChartNoAxesCombined size={16} />
              Shipyard audience
            </div>
            {traffic && traffic.visits > 0 && (
              <p>
                <strong>
                  {Intl.NumberFormat("en-US", {
                    notation: "compact",
                    maximumFractionDigits: 1,
                  }).format(traffic.visits)}
                </strong>{" "}
                sitewide visits · {traffic.period}
              </p>
            )}
            <Link
              href={ANALYTICS_PATH}
              target="_blank"
              className="member-link mt-1 inline-flex items-center gap-1"
            >
              Explore traffic trends <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>
      {(!locked || lines.length > 0) && !unavailable && (
        <a className="upgrade-review" href="#plan-summary">
          <span className="truncate">
            {title} ·{" "}
            {incomplete ? "Choose spots" : formatPricingOfferPrice(total)}
          </span>
          <span className="shrink-0">Review package</span>
        </a>
      )}
      <ProductBadgeCelebrationDialog
        open={badge}
        onOpenChange={setBadge}
        productPublicPath={productPublicPath}
      />
    </div>
  )
}
