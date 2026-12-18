import "server-only"
import { z } from "zod"
import { beginRelaunchCheckout } from "./relaunchCheckout"
import { getDiscountedPriceCents } from "@/lib/pricing/offer"
import { launchDay, readLaunchDay } from "@/lib/products/launch"
import {
  getLaunchSummary,
  scheduleFirstLaunch,
} from "@/lib/server/productLaunches"
import prisma from "@/lib/prisma"
import type { ActiveUser } from "@/lib/server/userStatus"
import {
  positionGroups,
  allocateCart,
  standaloneKind,
  conflictsWithPlan,
} from "@/lib/pricing/positions"
import { recordPositionChoices } from "@/lib/server/placementReservations"
import { dodoClient } from "@/lib/dodo"
import {
  checkoutAttemptId,
  createPlanCheckout,
  matchesPlacementPrice,
} from "@/lib/server/dodoCheckout"
import { fetchDodoCustomerByEmail } from "@/lib/fetchDodoCustomer"
import { createDodoCustomerPortalLinkByEmail } from "@/lib/dodoCustomerPortal"
import { revalidateProduct } from "@/lib/cache/revalidate"
import { refreshHomepageFeedCache } from "@/lib/server/homepage/feed"
import { invalidateProductAnalyticsRecordCache } from "@/lib/server/analytics/productAnalytics"
import { PAID_PLACEMENT_GRANT_SOURCES } from "@/lib/products/placement-grants"
import { getAppBaseUrl } from "@/lib/app-url"
import { projectEffectiveProductPlanGrant } from "@/lib/server/productPlanGrants"
import { enqueueProductPlanGrantBoundaryJobs } from "@/lib/server/productPlanGrantBoundarySchedule"

const MANAGED_SUBSCRIPTION_STATUSES = new Set(["active", "past_due", "on_hold"])

async function hasManagedSubscriptionForProduct(args: {
  slugs: string[]
  email: string
  productId: string
}) {
  const scope = (slug: string) => standaloneKind(slug) ?? "listing"
  const requested = new Set(args.slugs.map(scope))
  const customer = await fetchDodoCustomerByEmail(args.email)
  if (!customer) return false

  for await (const subscription of dodoClient.subscriptions.list({
    customer_id: customer.customer_id,
    page_size: 100,
  })) {
    const status = (subscription?.status || "").toString().toLowerCase()
    if (!MANAGED_SUBSCRIPTION_STATUSES.has(status)) continue

    const metadata =
      typeof subscription?.metadata === "object" && subscription.metadata
        ? (subscription.metadata as Record<string, unknown>)
        : null
    const metaProductId =
      (metadata?.productId as string | undefined) ||
      (metadata?.product_id as string | undefined)
    if (metaProductId !== args.productId) continue

    const subscriptionPlanId = metadata?.planId ?? metadata?.plan_id
    const where =
      metadata?.subscriptionPlans && subscription.product_id
        ? { externalId: subscription.product_id }
        : typeof subscriptionPlanId === "string"
          ? { id: subscriptionPlanId }
          : null
    if (!where) return true
    const existing = await prisma.plan.findUnique({
      where,
      select: { slug: true },
    })
    if (!existing || requested.has(scope(existing.slug))) return true
  }
  return false
}

async function publishFreeListing(
  productId: string,
  userId: string,
  day: string,
): Promise<CheckoutResult> {
  const now = new Date()
  const publication = await prisma.$transaction(async (tx) => {
    const result = await scheduleFirstLaunch(tx, productId, userId, day, now)
    if ("error" in result) return result
    const projection = await projectEffectiveProductPlanGrant(
      tx,
      productId,
      now,
    )
    return { result, jobs: projection.boundaryJobs }
  })
  if ("error" in publication) return publication
  // The transaction has committed. A failed refresh must not prompt another publish.
  const refreshes = await Promise.allSettled([
    Promise.resolve().then(() =>
      enqueueProductPlanGrantBoundaryJobs(publication.jobs),
    ),
    Promise.resolve().then(() => revalidateProduct(productId, "revalidate")),
    refreshHomepageFeedCache(),
    invalidateProductAnalyticsRecordCache(
      productId,
      "member.product.plan.updated",
    ),
  ])
  for (const result of refreshes) {
    if (result.status === "rejected")
      console.error("Could not refresh published listing", {
        productId,
        error: result.reason,
      })
  }
  return publication.result
}

const identifier = z.string().trim().min(1).max(128)
const checkoutFields = z.object({
  productId: identifier,
  plans: z.array(identifier).min(1).max(20),
  slots: z.array(z.string().trim().min(1).max(512)).max(24),
})

type CheckoutResult =
  | { error: string }
  | { published: string }
  | { scheduled: string }
  | { portalUrl: string }
  | { checkoutUrl: string }

export async function beginMemberCheckout(
  user: NonNullable<ActiveUser>,
  context: { productId: string; attemptId: string },
  form: FormData,
): Promise<CheckoutResult> {
  if (!(form instanceof FormData)) return { error: "invalid_plan" }
  const today = launchDay(new Date())
  const relaunch = form.get("relaunch") === "1"
  if (relaunch && !form.has("launchDate"))
    return { error: "invalid_launch_date" }
  const day = readLaunchDay(form, today)
  if (!day) return { error: "invalid_launch_date" }
  const parsed = checkoutFields.safeParse({
    productId: context?.productId,
    plans: form.getAll("planId"),
    slots: form.getAll("position"),
  })
  if (!parsed.success) return { error: "invalid_plan" }
  const {
    productId,
    plans: [planId, ...extras],
    slots,
  } = parsed.data
  const ids = [planId, ...extras.toSorted()]
  if (new Set(ids).size !== ids.length || new Set(slots).size !== slots.length)
    return { error: "choose_positions" }
  const attemptId = checkoutAttemptId(context.attemptId)
  const catalog = await prisma.plan.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      slug: true,
      externalId: true,
      isDefault: true,
      price: true,
      discount: true,
      paymentFrequencyCount: true,
      paymentFrequencyInterval: true,
      type: true,
      assignments: {
        where: { enabled: true },
        select: { feature: { select: { key: true } } },
      },
    },
  })

  if (catalog.length !== ids.length) return { error: "invalid_plan" }
  const byId = new Map(catalog.map((plan) => [plan.id, plan]))
  const plans = ids.map((id) => {
    const p = byId.get(id)!
    return {
      ...p,
      features: p.assignments.map((a) => ({
        key: a.feature.key,
        enabled: true,
      })),
    }
  })
  const plan = plans[0]
  if (plan.price === 0) {
    if (relaunch) return { error: "relaunch_required" }
    if (!plan.isDefault || plans.length !== 1 || slots.length)
      return { error: "invalid_plan" }
    return publishFreeListing(productId, user.id, day).catch((error) => {
      console.error("Unable to publish listing", { productId, error })
      return { error: "publish_failed" }
    })
  }
  if (!relaunch && day !== today) return { error: "promote_after_launch" }
  if (plans.some((p) => !p.externalId?.trim() || p.price <= 0))
    return { error: "plan_not_configured" }

  const now = new Date()
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      userId: user.id,
      status: { in: ["published", "draft"] },
    },
    select: {
      id: true,
      slug: true,
      status: true,
      keywords: true,
      launches: relaunch && {
        where: { state: "launched", launchDate: new Date(day) },
        select: { id: true },
        take: 1,
      },
      category: { select: { name: true, slug: true } },
      categories: {
        select: { category: { select: { name: true, slug: true } } },
      },
      planGrants: {
        where: {
          source: { in: [...PAID_PLACEMENT_GRANT_SOURCES] },
          status: "active",
          startsAt: { lte: now },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: {
          plan: {
            select: {
              slug: true,
              assignments: {
                where: { enabled: true },
                select: { feature: { select: { key: true } } },
              },
            },
          },
        },
      },
    },
  })
  if (!product) return { error: "listing_unavailable" }

  // Reject an outdated form before price checks or placement reservations.
  if (relaunch && product.launches?.length) return { error: "launch_day_taken" }
  if (!relaunch && product.status === "draft") {
    const launch = await getLaunchSummary(product.id)
    if (launch.scheduled) return { error: "promote_after_launch" }
    if (launch.lastLaunch) return { error: "relaunch_required" }
  }

  const targets = {
    categories: Array.from(
      new Map(
        [product.category, ...product.categories.map((c) => c.category)].map(
          (c) => [c.slug, c],
        ),
      ).values(),
    ),
    keywords: product.keywords,
  }
  const lines = allocateCart(plans, slots, targets)
  if (!lines) return { error: "choose_positions" }
  const existing = product.planGrants.map(({ plan }) => ({
    slug: plan.slug,
    features: plan.assignments.map((a) => a.feature.key),
  }))
  for (const p of plans) {
    const kind = standaloneKind(p.slug)
    const groups = positionGroups(
      p.slug,
      p.features.map((f) => f.key),
      targets,
    )
    if (
      conflictsWithPlan(
        p.slug,
        groups,
        kind
          ? existing.filter(
              (e) =>
                !standaloneKind(e.slug) ||
                (standaloneKind(e.slug) === kind &&
                  (kind === "weekly" || kind === "partner")),
            )
          : existing,
      )
    )
      return { error: "plan_already_paid" }
  }
  const subscriptions = plans.filter((p) => p.type === "recurring_price")
  if (subscriptions.length) {
    const existingSubscription = await hasManagedSubscriptionForProduct({
      slugs: subscriptions.map((sub) => sub.slug),
      email: user.email,
      productId,
    })
    if (existingSubscription) {
      const link = await createDodoCustomerPortalLinkByEmail(user.email)
      return link
        ? { portalUrl: link }
        : { error: "subscription_portal_failed" }
    }
  }
  if (relaunch || slots.length) {
    try {
      if (
        !(
          await Promise.all(
            plans.map((p) =>
              matchesPlacementPrice({ ...p, externalId: p.externalId! }),
            ),
          )
        ).every(Boolean)
      )
        return { error: "placement_price" }
    } catch {
      return { error: "checkout_init_failed" }
    }
  }
  const owners = new Map(
    lines.flatMap((l) => l.positions.map((slot) => [slot, l.plan.id] as const)),
  )
  const bookingId = await recordPositionChoices(
    productId,
    planId,
    slots,
    owners,
    relaunch ? attemptId + ":relaunch:" + day : attemptId,
  )
  if (bookingId === null) return { error: "position_taken" }
  const oneTime = lines.filter((l) => l.plan.type === "one_time_price")
  const bundled = lines.length > 1 || lines[0].quantity > 1
  const returnUrl = new URL("/api/billing/dodo/return", getAppBaseUrl())
  returnUrl.searchParams.set("productId", product.id)
  returnUrl.searchParams.set("planId", plan.id)
  if (relaunch) returnUrl.searchParams.set("planRelaunch", "1")
  if (subscriptions.length) returnUrl.searchParams.set("enrollment", "1")

  try {
    const openSession = () =>
      createPlanCheckout({
        attemptId: bookingId ?? attemptId,
        productSlug: product.slug,
        plan: {
          externalId: plan.externalId!,
          type: subscriptions.length ? "recurring_price" : plan.type,
        },
        cart: lines.map((l) => ({
          product_id: l.plan.externalId!,
          quantity: l.quantity,
        })),
        customer: {
          email: user.email,
          name: `${user.firstName} ${user.lastName}`.trim(),
        },
        metadata: {
          productId,
          planId,
          userId: user.id,
          ...(relaunch
            ? {
                purpose: "plan_relaunch" as const,
                launchDate: day,
                relaunchProduct: plan.externalId!,
                ...(subscriptions.length ? { relaunchSubscription: "1" } : {}),
              }
            : {}),
          ...(bookingId ? { bookingId } : {}),
          ...(bundled
            ? {
                reservedPlans: JSON.stringify([...new Set(owners.values())]),
                ...(oneTime.length
                  ? {
                      oneTimeCart: JSON.stringify(
                        oneTime.map((l) => [l.plan.id, l.quantity]),
                      ),
                    }
                  : {}),
                ...(subscriptions.length
                  ? {
                      subscriptionPlans: JSON.stringify(
                        subscriptions.map((p) => p.id),
                      ),
                    }
                  : {}),
              }
            : {}),
        },
        returnUrl: returnUrl.toString(),
      })
    if (relaunch) {
      const total = lines.reduce(
        (sum, line) => sum + getDiscountedPriceCents(line.plan) * line.quantity,
        0,
      )
      return await beginRelaunchCheckout(
        user.id,
        productId,
        day,
        plan.externalId!,
        total,
        openSession,
      )
    }
    const checkout = await openSession()
    return { checkoutUrl: checkout.url }
  } catch {
    console.error("Failed to start checkout", { productId, planId })
    return { error: "checkout_init_failed" }
  }
}
