"use server"

import { auth } from "@clerk/nextjs/server"
import prisma from "@/lib/prisma"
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
import { Prisma, ProductStatus } from "@/lib/vendor/prisma/client"
import { getDefaultPlanName } from "@/lib/server/planDefaults"
import {
  getActiveUserByClerkId,
  INACTIVE_ACCOUNT_MESSAGE,
} from "@/lib/server/userStatus"
import { fetchDodoCustomerByEmail } from "@/lib/fetchDodoCustomer"
import { createDodoCustomerPortalLinkByEmail } from "@/lib/dodoCustomerPortal"
import { revalidateProduct } from "@/lib/cache/revalidate"
import { refreshHomepageFeedCache } from "@/lib/server/homepage/feed"
import { invalidateProductAnalyticsRecordCache } from "@/lib/server/analytics/productAnalytics"
import { PAID_PLACEMENT_GRANT_SOURCES } from "@/lib/products/placement-grants"
import { memberProductUpgradePath } from "@/lib/routes"
import { getAppBaseUrl } from "@/lib/app-url"
import { resolveEffectivePlanGrant } from "@/lib/products/effective-plan-grants"
import { projectEffectiveProductPlanGrant } from "@/lib/server/productPlanGrants"
import { enqueueProductPlanGrantBoundaryJobs } from "@/lib/server/productPlanGrantBoundarySchedule"

import { redirect } from "next/navigation"

import { isStandalonePlacementPlan } from "@/lib/constants"
import { memberProductIndex } from "@/lib/server/memberProductList"
import { summarizeDraft } from "@/lib/productWizard/draft"
import {
  listingFilters,
  type ProductListQuery,
} from "@/lib/products/member-list"

const MANAGED_SUBSCRIPTION_STATUSES = new Set(["active", "past_due", "on_hold"])

async function refreshHomepageFeedCacheAfterMemberProductChange(
  reason: string,
  productId?: string,
) {
  try {
    return await refreshHomepageFeedCache()
  } catch (error) {
    console.error("Failed to refresh homepage feed cache after member change", {
      reason,
      productId,
      error,
    })
    return null
  }
}

async function invalidateProductAnalyticsAfterMemberProductChange(
  reason: string,
  productId?: string,
) {
  if (!productId) return null

  try {
    return await invalidateProductAnalyticsRecordCache(productId, reason)
  } catch (error) {
    console.error(
      "Failed to invalidate product analytics after member change",
      {
        reason,
        productId,
        error,
      },
    )
    return null
  }
}

const memberProductPlanGrantSelect = {
  id: true,
  source: true,
  startsAt: true,
  createdAt: true,
  plan: {
    select: {
      id: true,
      name: true,
      price: true,
      slug: true,
    },
  },
} satisfies Prisma.ProductPlanGrantSelect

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
  } as any)) {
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

export async function getUserProducts(params?: ProductListQuery) {
  const { userId } = await auth()
  if (!userId) throw new Error("Unauthenticated")
  const user = await getActiveUserByClerkId(userId)
  if (!user) throw new Error(INACTIVE_ACCOUNT_MESSAGE)

  const filters = listingFilters(params)
  const { items, published, drafts, archived } = await memberProductIndex(
    user.id,
    filters,
  )
  const all = published + drafts + archived
  const totals = { published, draft: drafts, archived }
  const total = filters.status ? totals[filters.status] : all
  const ids = items.filter((item) => !item.working).map((item) => item.id)
  const draftIds = items.filter((item) => item.working).map((item) => item.id)
  const now = new Date()
  const where = { userId: user.id, id: { in: ids } }
  const summary = {
    id: true,
    slug: true,
    name: true,
    logo: true,
    status: true,
    planId: true,
    websiteUrl: true,
    updatedAt: true,
    category: { select: { name: true } },
  } satisfies Prisma.ProductSelect
  const [products, working] = await Promise.all([
    !ids.length
      ? []
      : filters.planId
        ? prisma.product.findMany({ where, select: summary }).then((rows) =>
            rows.map((row) => ({
              ...row,
              verification: null,
              analytics: null,
              planGrants: [],
            })),
          )
        : prisma.product.findMany({
            where,
            select: {
              ...summary,
              verification: { select: { isVerified: true } },
              analytics: { select: { websiteClicks: true } },
              planGrants: {
                where: {
                  status: "active",
                  startsAt: { lte: now },
                  OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
                },
                select: memberProductPlanGrantSelect,
              },
            },
          }),
    !draftIds.length
      ? []
      : prisma.productDraft.findMany({
          where: { userId: user.id, mode: "member", id: { in: draftIds } },
          select: {
            id: true,
            payload: true,
            currentStep: true,
            updatedAt: true,
          },
        }),
  ])
  const listed = products.map(({ planGrants, ...product }) => ({
    product,
    plan: resolveEffectivePlanGrant(
      planGrants.filter(({ plan }) => !isStandalonePlacementPlan(plan.slug)),
    )?.plan,
  }))
  const fallback =
    !filters.planId && listed.some(({ plan }) => !plan)
      ? await getDefaultPlanName()
      : null
  const listings = listed.map(({ product, plan }) => ({
    ...product,
    plan: plan?.name ?? fallback ?? "Free",
  }))
  const unfinished = working.map((draft) => ({
    id: draft.id,
    updatedAt: draft.updatedAt,
    ...summarizeDraft(draft.payload, draft.currentStep),
  }))
  const draftsById = new Map(unfinished.map((row) => [row.id, row]))
  const productsById = new Map(listings.map((row) => [row.id, row]))
  const rows = items
    .map((item) => (item.working ? draftsById : productsById).get(item.id))
    .filter((row) => row !== undefined)
  return { total, totals, rows }
}

// Attach or remove a plan from a product owned by the current user
async function setProductPlanAction(
  productId: string,
  planId: string,
  options: { publish?: boolean } = {},
) {
  const { userId } = await auth()
  if (!userId) return { error: "Unauthenticated" }

  const user = await getActiveUserByClerkId(userId)
  if (!user) return { error: INACTIVE_ACCOUNT_MESSAGE }

  const product = await prisma.product.findFirst({
    where: { id: productId, userId: user.id },
    select: {
      id: true,
      status: true,
    },
  })
  if (!product) return { error: "Product not found or not owned by user" }

  const plan = await prisma.plan.findUnique({
    where: { id: planId },
    select: { id: true, isDefault: true, price: true },
  })
  if (!plan) return { error: "Plan not found" }
  if (!plan.isDefault || plan.price > 0) {
    return { error: "Paid plans require verified checkout" }
  }

  const now = new Date()
  const projection = await prisma.$transaction(async (tx) => {
    const projectedPlan = await projectEffectiveProductPlanGrant(
      tx,
      productId,
      now,
    )
    if (options.publish && product.status === ProductStatus.draft) {
      await tx.product.update({
        where: { id: productId },
        data: { status: ProductStatus.published, publishedAt: now },
      })
    }
    return projectedPlan
  })
  enqueueProductPlanGrantBoundaryJobs(projection.boundaryJobs)
  revalidateProduct(productId, "revalidate")
  await refreshHomepageFeedCacheAfterMemberProductChange(
    "member.product.plan.updated",
    productId,
  )
  await invalidateProductAnalyticsAfterMemberProductChange(
    "member.product.plan.updated",
    productId,
  )

  return { success: true }
}

// Start checkout on DodoPayments when plan has externalId
async function startPlanCheckoutAction(
  productId: string,
  planId: string,
  attemptId: string,
  slots: string[],
  extraIds: string[],
) {
  const { userId } = await auth()
  if (!userId) return { error: "Unauthenticated" }

  const user = await getActiveUserByClerkId(userId)
  if (!user) return { error: INACTIVE_ACCOUNT_MESSAGE }

  const now = new Date()
  const product = await prisma.product.findFirst({
    where: { id: productId, userId: user.id },
    select: {
      id: true,
      slug: true,
      keywords: true,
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
  if (!product) return { error: "Product not found or not owned by user" }

  const ids = [planId, ...extraIds.toSorted()]
  if (ids.length > 20) return { slotError: "choose_positions" }
  const catalog = await prisma.plan.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      slug: true,
      externalId: true,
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

  const plans = ids.flatMap((id) =>
    catalog
      .filter((p) => p.id === id)
      .map((p) => ({
        ...p,
        features: p.assignments.map((a) => ({
          key: a.feature.key,
          enabled: true,
        })),
      })),
  )
  if (
    plans.length !== ids.length ||
    plans.some((p) => !p.externalId || p.price <= 0)
  )
    return { slotError: "plan_not_configured" }
  const plan = plans[0]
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
  if (!lines) return { slotError: "choose_positions" }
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
      return { slotError: "plan_already_paid" }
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
        ? { redirectUrl: link }
        : { slotError: "subscription_portal_failed" }
    }
  }
  if (slots.length) {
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
        return { slotError: "placement_price" }
    } catch {
      return { slotError: "checkout_init_failed" }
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
    attemptId,
  )
  if (bookingId === null) return { slotError: "position_taken" }
  const oneTime = lines.filter((l) => l.plan.type === "one_time_price")
  const bundled = lines.length > 1 || lines[0].quantity > 1
  const returnUrl = new URL("/api/billing/dodo/return", getAppBaseUrl())
  returnUrl.searchParams.set("productId", product.id)
  returnUrl.searchParams.set("planId", plan.id)
  if (subscriptions.length) returnUrl.searchParams.set("enrollment", "1")

  try {
    const checkout = await createPlanCheckout({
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
    return { redirectUrl: checkout.url }
  } catch (e) {
    console.error("Failed to start checkout:", e)
    return { error: "Checkout initialization failed" }
  }
}

// Unified server action to choose/upgrade a plan for a product
// Usage from a form: const action = choosePlanAction.bind(null, { productId, redirectPath })
export async function choosePlanAction(
  ctx: PlanCheckoutContext,
  formData: FormData,
) {
  const result = await choosePlanForCheckout(ctx, formData)
  if (result) redirect(result.checkoutUrl)
}

type PlanCheckoutContext = {
  attemptId: string
  productId: string
  redirectPath: string
  errorRedirectPath?: string
}

export async function choosePlanForCheckout(
  ctx: PlanCheckoutContext,
  formData: FormData,
) {
  "use server"
  const planId = formData.get("planId")?.toString() || ""
  if (!planId) return
  const selectedPlanParam = `planId=${encodeURIComponent(planId)}`
  const errorRedirectPath = ctx.errorRedirectPath ?? ctx.redirectPath
  const errorRedirect = (error: string) => {
    const separator = errorRedirectPath.includes("?") ? "&" : "?"
    return `${errorRedirectPath}${separator}error=${error}&${selectedPlanParam}`
  }

  // Try to start checkout when plan requires payment
  const plan = await prisma.plan.findUnique({
    where: { id: planId },
    select: { id: true, slug: true, externalId: true, price: true, type: true },
  })
  if (!plan) return

  const ownership = await requireOwnedProduct(ctx.productId)
  if ("error" in ownership) return

  // Free plans (no price): attach immediately
  if ((plan.price || 0) === 0) {
    await setProductPlanAction(ctx.productId, planId, { publish: true })
    redirect(`${ctx.redirectPath}?upgraded=1`)
  }

  // Paid plans must have an externalId to start checkout
  if ((plan.price || 0) > 0 && !plan.externalId) {
    redirect(errorRedirect("plan_not_configured"))
  }

  // Start hosted checkout for paid plans
  const attemptId = checkoutAttemptId(ctx.attemptId)
  const session = await startPlanCheckoutAction(
    ctx.productId,
    planId,
    attemptId,
    formData.getAll("position").map(String),
    formData.getAll("planId").slice(1).map(String),
  )
  if (session.slotError) redirect(errorRedirect(session.slotError))
  if (session.redirectUrl) return { checkoutUrl: session.redirectUrl }

  // If checkout couldn't be created, do NOT grant the plan
  redirect(
    `${memberProductUpgradePath(ownership.product.slug)}?${new URLSearchParams({ error: "checkout_init_failed", planId, attempt: attemptId })}`,
  )
}

async function requireOwnedProduct(productId: string) {
  const { userId } = await auth()
  if (!userId) return { error: "Unauthenticated" as const } as const
  const user = await getActiveUserByClerkId(userId)
  if (!user) return { error: INACTIVE_ACCOUNT_MESSAGE }

  const product = await prisma.product.findFirst({
    where: { id: productId, userId: user.id },
    select: { id: true, slug: true, userId: true, name: true, status: true },
  })
  if (!product)
    return { error: "Product not found or not owned by user" as const } as const

  return { user, product }
}
