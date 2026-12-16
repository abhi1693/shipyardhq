"use client"

import { LaunchDatePicker } from "@/components/molecules/LaunchDatePicker"
import { ScheduledLaunchReview } from "./ScheduledLaunchReview"
import {
  formatLaunchDay,
  formatLaunchWeek,
  launchDay,
} from "@/lib/products/launch"
import { Button } from "@/components/atoms/button"
import { useId, useState } from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  CalendarDays,
  Layers,
  Tags,
} from "lucide-react"
import type { PublicPlan } from "@/actions/public/plans/actions"
import { useBillingPortal } from "@/hooks/useBillingPortal"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { ListingPlanChoices } from "@/components/molecules/ListingPlanChoices"
import { Checkbox } from "@/components/atoms/checkbox"
import { Radio } from "@/components/atoms/radio"
import { LaunchPackageSummary } from "@/components/molecules/LaunchPackageSummary"
import { SponsorPositionPicker } from "@/components/molecules/SponsorPositionPicker"
import {
  positionScope,
  standaloneKind,
  positionGroups,
  type PlacementTargets,
} from "@/lib/pricing/positions"
import type { occupiedPositions } from "@/lib/server/placementReservations"
import { PlanCheckoutForm } from "@/components/molecules/PlanCheckoutForm"
import {
  launchOptions,
  planRate,
  planTerm,
  sponsorOptions,
} from "@/lib/pricing/upgrade"
import {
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
  relaunch?: boolean
  today?: string
  initialDay?: string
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
  subscriptionLocked: boolean
  assignedAt: string | null
  boostEndsAt: string | null
  traffic: { visits: number; period: string } | null
}

type Slot = ReturnType<typeof sponsorOptions>[number]
function Placement({
  partnerGroup,
  slot,
  status,
  selected,
  choose,
  product,
}: {
  partnerGroup: string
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
      <span className="min-w-0 flex-1 wrap-anywhere">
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
      {kind === "partner" ? (
        <Radio
          name={partnerGroup}
          aria-label={name}
          checked={selected?.id === plan.id}
          value={plan.id}
          onChange={() => choose(plan.id)}
        />
      ) : (
        <Checkbox
          aria-label={name}
          checked={selected?.id === plan.id}
          onCheckedChange={() => choose(plan.id)}
        />
      )}
    </label>
  )
}

type Cart = {
  choice?: string
  picks: Record<string, string>
  extras: string[]
  extraPicks: string[]
}
function newCart(choice?: string): Cart {
  return { choice, picks: {}, extras: [], extraPicks: [] }
}
type Line = { plan: PublicPlan; positions: string[]; amountCents: number }
function toggle(values: string[], id: string) {
  return values.includes(id) ? values.filter((v) => v !== id) : [...values, id]
}
function BasketCheckout({
  lines,
  context,
  day,
  relaunch,
}: {
  relaunch: boolean
  day?: string
  lines: Line[]
  context: React.ComponentProps<typeof PlanCheckoutForm>["context"]
}) {
  const recurring = lines.some((l) => l.plan.type === "recurring_price")
  return (
    <PlanCheckoutForm
      key={JSON.stringify(
        lines.map((line) => [line.plan.id, ...line.positions]),
      )}
      label={recurring ? "Continue to subscription" : "Continue to checkout"}
      context={context}
    >
      {relaunch && <input type="hidden" name="relaunch" value="1" />}
      {day && <input type="hidden" name="launchDate" value={day} />}
      {lines.map((l) => (
        <input type="hidden" key={l.plan.id} name="planId" value={l.plan.id} />
      ))}
      {lines
        .flatMap((l) => l.positions)
        .map((id) => (
          <input type="hidden" key={id} name="position" value={id} />
        ))}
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
  relaunch = false,
  today = launchDay(new Date()),
  initialDay = today,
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
  subscriptionLocked,
  assignedAt,
  boostEndsAt,
}: Props) {
  const partnerGroup = useId()
  const [day, setDay] = useState(initialDay)
  const { pending, openPortal } = useBillingPortal()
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
  const requestedExtra = allSlots.find(
    (s) => s.plan && s.plan.id === requestedId,
  )
  const remainingPicks = Array.from(
    new Map(remaining.map((id) => [positionScope(id), id])).values(),
  )
  const targets = { categories, keywords: product.keywords }
  const positionsFor = (plan: PublicPlan) =>
    positionGroups(
      plan.slug,
      plan.features.filter((f) => f.enabled).map((f) => f.key),
      targets,
    )
  const resumed = remainingPicks.length
    ? allSlots.flatMap(({ plan }) =>
        plan?.type === "one_time_price" &&
        positionsFor(plan).some((g) =>
          g.options.some((o) => remainingPicks.includes(o.id)),
        )
          ? [plan.id]
          : [],
      )
    : []
  const initialId =
    requestedExtra || resumed.length
      ? plans.find((p) => p.isDefault)?.id
      : requestedId
  const requested = plans.find((p) => p.id === initialId)
  const available = [
    ...(locked ? [] : launch),
    ...allSlots.flatMap((s) => (s.plan && s.plan.price > 0 ? [s.plan] : [])),
  ]
  const initialType =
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
  const [carts, setCarts] = useState<Partial<Record<PublicPlan["type"], Cart>>>(
    () => ({
      [initialType]: {
        ...newCart(initialId),
        extras: resumed.length
          ? resumed
          : requestedExtra?.plan
            ? [requestedExtra.plan.id]
            : [],
        extraPicks: remainingPicks,
      },
    }),
  )
  const cart = carts[type]!
  const { choice, picks, extras, extraPicks } = cart
  function update(values: Partial<Cart>) {
    setCarts({ ...carts, [type]: { ...cart, ...values } })
  }
  const selected =
    options.find((p) => p.id === choice) ??
    (relaunch
      ? options.find((p) => p.price > 0)
      : options.find((p) => p.id === currentPlan?.id)) ??
    options[0]
  const unavailable = !locked && !!choice && selected?.id !== choice
  const active = locked ? currentPlan : selected
  const isCurrent = published && currentPlan?.id === active?.id
  const canToggle = new Set(available.map((p) => p.type)).size > 1

  function switchType(next: PublicPlan["type"]) {
    if (!carts[next]) {
      const corresponding = launchOptions(plans, next).find(
        (plan) => plan.name === selected?.name,
      )
      setCarts({ ...carts, [next]: newCart(corresponding?.id) })
    }
    setType(next)
  }
  if (!relaunch && !published && day > today) {
    const free = plans.find((plan) => plan.isDefault && plan.price === 0)
    if (free)
      return (
        <ScheduledLaunchReview
          product={product}
          today={today}
          day={day}
          onChange={setDay}
          planId={free.id}
          attemptId={checkoutAttemptId}
          back={redirectPath}
        />
      )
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
  const groups = positionsFor(active)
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
  const taken = inventory.taken
  const activePartner = plans.find(
    (p) => activeExtras.includes(p.id) && standaloneKind(p.slug) === "partner",
  )
  function alreadyActive({ plan, kind }: Slot & { plan: PublicPlan }) {
    if (kind === "partner") return !!activePartner
    if (kind === "weekly")
      return plans.some(
        (p) =>
          activeExtras.includes(p.id) && standaloneKind(p.slug) === "weekly",
      )
    return plan.type === "recurring_price" && activeExtras.includes(plan.id)
  }
  function addExtra(plan: PublicPlan, kind: Slot["kind"]) {
    if (kind === "partner") {
      const partnerIds = slots
        .filter((s) => s.kind === kind)
        .map((s) => s.plan?.id)
      update({
        extras: [...extras.filter((id) => !partnerIds.includes(id)), plan.id],
        extraPicks: extraPicks.filter(
          (slot) => positionScope(slot) !== "partner",
        ),
      })
      return
    }
    const spots = positionsFor(plan).flatMap((g) =>
      g.options.filter((o) => !taken.includes(o.id)),
    )
    update({
      extras: [...extras, plan.id],
      extraPicks:
        spots.length === 1 ? [...extraPicks, spots[0].id] : extraPicks,
    })
  }
  function chooseSpot(id: string) {
    const scope = positionScope(id)
    const next =
      scope === "weekly" || scope === "partner"
        ? [...extraPicks.filter((slot) => positionScope(slot) !== scope), id]
        : toggle(extraPicks, id)
    update({ extraPicks: next })
  }
  const selectedExtras = extrasByKind.flatMap(({ offers }) =>
    offers
      .filter((s) => extras.includes(s.plan.id) && !alreadyActive(s))
      .map(({ plan }) => {
        const options = positionsFor(plan)
        const positions = options.flatMap((g) =>
          g.options
            .filter((o) => extraPicks.includes(o.id) && !taken.includes(o.id))
            .map((o) => o.id),
        )
        // Preview one spot until a selection is made. Checkout still requires exact positions.
        const amountCents =
          getDiscountedPriceCents(plan) * Math.max(1, positions.length)
        return { plan, positions, amountCents, options }
      }),
  )
  function removeExtra({ plan, positions }: Pick<Line, "plan" | "positions">) {
    update({
      extras: extras.filter((id) => id !== plan.id),
      extraPicks: extraPicks.filter((id) => !positions.includes(id)),
    })
  }
  const chosen = groups.flatMap((g) =>
    g.options.filter((o) =>
      locked
        ? inventory.own.some((r) => r.planId === active.id && r.slot === o.id)
        : !taken.includes(o.id) && o.id === picks[g.key],
    ),
  )
  const missing = !locked && chosen.length !== groups.length
  const incomplete = selectedExtras.find((l) => !l.positions.length)
  const lines: Line[] = [
    ...(!locked && !isCurrent && active.price
      ? [
          {
            plan: active,
            amountCents: getDiscountedPriceCents(active),
            positions: chosen.map((o) => o.id),
          },
        ]
      : []),
    ...selectedExtras,
  ]
  const total = lines.reduce((sum, l) => sum + l.amountCents, 0)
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
      onChange={(key, id) => update({ picks: { ...picks, [key]: id } })}
      heading={"Included with " + active.name}
    />
  )
  const billingToggle = canToggle && (
    <div className="upgrade-toggle" role="group" aria-label="Billing type">
      {(["one_time_price", "recurring_price"] as const).map((t) => (
        <Button
          variant="ghost"
          size="auto"
          key={t}
          aria-pressed={type === t}
          onClick={() => switchType(t)}
        >
          {t === "one_time_price" ? "One-time" : "Subscription"}
        </Button>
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
          Listing preview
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
            <p className="line-clamp-2 text-[13px] wrap-anywhere text-[#526964]">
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
        />
        {full ? (
          <p role="status">Your product already has this placement.</p>
        ) : unconfigured ? (
          <p role="status">Payment unavailable for a selected placement.</p>
        ) : missing ? (
          <Button asChild size="auto" className="member-primary w-full">
            <a href="#choose-positions">Choose positions</a>
          </Button>
        ) : incomplete ? (
          <Button asChild size="auto" className="member-primary w-full">
            <a href={"#extra-" + incomplete.plan.id}>
              {(
                {
                  weekly: "Choose a card",
                  partner: "Choose a side",
                  category: "Choose categories",
                  tag: "Choose tags",
                } as Record<string, string>
              )[incomplete.options[0]?.key] ?? "Choose a spot"}
            </a>
          </Button>
        ) : lines.length ? (
          <>
            <BasketCheckout
              relaunch={relaunch}
              day={published && !relaunch ? undefined : day}
              lines={lines}
              context={{
                attemptId: checkoutAttemptId,
                productId: product.id,
              }}
            />
            <p className="text-xs text-[#526964]">
              Taxes, if applicable, appear at checkout.
            </p>
          </>
        ) : null}
        {relaunch && !lines.length && (
          <p role="status" className="text-sm">
            Choose a paid plan or add a sponsorship to relaunch.
          </p>
        )}
        {!relaunch && !locked && !isCurrent && !lines.length && (
          <PlanCheckoutForm
            label="Publish for free"
            context={{
              attemptId: checkoutAttemptId,
              productId: product.id,
            }}
          >
            <input type="hidden" name="planId" value={active.id} />
            <input type="hidden" name="launchDate" value={day} />
          </PlanCheckoutForm>
        )}
        {(subscriptionLocked ||
          plans.some(
            (p) => p.type === "recurring_price" && activeExtras.includes(p.id),
          )) && (
          <Button
            variant="ghost"
            size="auto"
            type="button"
            className="member-link h-10 w-full border"
            pending={pending}
            pendingLabel="Opening billing…"
            onClick={openPortal}
          >
            Manage subscription
          </Button>
        )}
      </div>
    </aside>
  )

  return (
    <div className="upgrade-page">
      <header className="member-heading">
        <div>
          <h1>
            {relaunch
              ? `Relaunch ${product.name}`
              : locked
                ? `${product.name} · Current plan`
                : published
                  ? `Promote ${product.name}`
                  : `Launch ${product.name}`}
          </h1>
          <p>
            {relaunch
              ? "Plan benefits start when you pay and may expire before your relaunch. Only the first subscription payment includes a relaunch."
              : locked
                ? "Your plan stays active when you add a sponsorship."
                : published
                  ? "Compare plans or sponsor a placement on your current plan."
                  : "Your first launch is free. Each relaunch requires a separate purchase."}
          </p>
        </div>
        <Link href={redirectPath} className="member-link">
          Back to product
        </Link>
      </header>
      {remaining.length > 0 && (
        <p role="status" className="member-panel mb-4 p-4 text-sm">
          Review your remaining spots before paying.{" "}
          {remaining.some((id) => taken.includes(id)) &&
            "Some spots are already active for this product."}
        </p>
      )}
      <div className="upgrade-layout">
        <div className="min-w-0 space-y-6">
          {relaunch && (
            <section className="member-panel space-y-1 p-4">
              <h2>Relaunch · {formatLaunchDay(day)} UTC</h2>
              <p className="text-sm text-[#526964]">
                Launch week · {formatLaunchWeek(day)} UTC
              </p>
            </section>
          )}
          {!relaunch && !published && (
            <section className="member-panel flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <h2>Launch date</h2>
                <p className="mt-1 text-[13px] text-[#526964]">
                  Launch week · {formatLaunchWeek(day)} UTC
                </p>
              </div>
              <div className="w-full sm:w-60">
                <LaunchDatePicker value={day} today={today} onChange={setDay} />
              </div>
            </section>
          )}
          <section className="space-y-3">
            {!locked && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>Listing plan</h2>
                {billingToggle}
              </div>
            )}
            <ListingPlanChoices
              options={options}
              active={unavailable ? undefined : active}
              locked={locked}
              currentId={published ? currentPlan?.id : undefined}
              onSelect={(choice) => update({ choice })}
            />
          </section>
          {picker && (
            <p className="text-sm text-[#526964]">
              Products sharing a spot take turns hourly.
            </p>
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
                    : "Each spot is a one-time purchase."}{" "}
                {!picker &&
                  extrasByKind.length > 0 &&
                  "Products sharing a spot take turns hourly."}
              </p>
              {extrasByKind.map(({ kind, offers }) => (
                <div key={kind} className="member-panel divide-y">
                  {kind === "partner" && (
                    <h3 className="px-4 py-3 font-semibold">
                      Featured partner rows{" "}
                      <span className="ml-1 text-xs font-normal text-[#526964]">
                        Choose one row and one side
                      </span>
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
                          partnerGroup={partnerGroup}
                          slot={slot}
                          product={product}
                          selected={selected?.plan}
                          status={
                            placementActive
                              ? kind === "partner" &&
                                activePartner &&
                                placementSlug(activePartner.slug) !==
                                  placementSlug(plan.slug)
                                ? "Another row is active"
                                : "Active"
                              : undefined
                          }
                          choose={
                            placementActive
                              ? undefined
                              : () =>
                                  selected
                                    ? removeExtra(selected)
                                    : addExtra(plan, kind)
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
                              onChange={(_, id) => chooseSpot(id)}
                            />
                            <Button
                              variant="ghost"
                              size="auto"
                              type="button"
                              className="member-link"
                              onClick={() => removeExtra(selected)}
                            >
                              Remove selection
                            </Button>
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
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[13px]">
            {!unavailable && (priority || spotlight) && (
              <Link
                href={spotlight ? HOME_PATH : BROWSE_PATH}
                target="_blank"
                className="member-link inline-flex items-center gap-1"
              >
                {spotlight ? "See the homepage" : "Explore Browse"}{" "}
                <ArrowUpRight size={14} aria-hidden />
              </Link>
            )}
            <Link
              href={ANALYTICS_PATH}
              target="_blank"
              className="member-link inline-flex items-center gap-1"
            >
              <ChartNoAxesCombined size={16} aria-hidden />
              {traffic && traffic.visits > 0
                ? Intl.NumberFormat("en-US", {
                    notation: "compact",
                    maximumFractionDigits: 1,
                  }).format(traffic.visits) +
                  " visits · " +
                  traffic.period
                : "View site traffic"}
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          </div>
        </div>
      </div>
      {((!isCurrent && !locked) || lines.length > 0) && !unavailable && (
        <Button asChild size="auto" className="upgrade-review">
          <a href="#plan-summary">
            <span className="truncate">
              {active.name} · {incomplete ? "Est. " : ""}
              {formatPricingOfferPrice(total)}
            </span>
            <span className="shrink-0">
              {lines.length ? "Review package" : "Review and publish"}
            </span>
          </a>
        </Button>
      )}
    </div>
  )
}
