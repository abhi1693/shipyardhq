import { occupiedPositions } from "@/lib/server/placementReservations"
import { standaloneKind, positionGroups } from "@/lib/pricing/positions"
import { SubscriptionRecoveryNotice } from "@/components/molecules/SubscriptionRecoveryNotice"
import { getSubscriptionRecoveryNotice } from "@/lib/server/subscriptionRecoveryNotice"
import { checkoutAttemptId } from "@/lib/server/dodoCheckout"
import { connection } from "next/server"
import { auth } from "@clerk/nextjs/server"

import { getTrafficWindow } from "@/lib/server/analytics/trafficWindow"
import { redirect, unstable_rethrow } from "next/navigation"

import { getPublicPlans } from "@/actions/public/plans/actions"
import { requireManageableProduct } from "@/lib/server/productAccess"
import {
  memberProductPath,
  memberProductUpgradePath,
  memberProductsStatusPath,
  productPath,
} from "@/lib/routes"
import { ProductUpgradeProvisioning } from "@/components/templates/member/products/ProductUpgradeProvisioning"
import prisma from "@/lib/prisma"
import { resolveEffectivePlanGrant } from "@/lib/products/effective-plan-grants"
export default async function ProductUpgradePage({
  params,
  searchParams,
}: {
  searchParams: Promise<{
    attempt?: string | string[]
    planId?: string
    nextPosition?: string | string[]
  }>
  params: Promise<{ slug: string }>
}) {
  await connection()
  await auth.protect()

  const { slug } = await params

  if (!slug) {
    redirect(memberProductsStatusPath("invalid"))
  }

  const { product } = await requireManageableProduct(slug, {
    missingRedirect: memberProductsStatusPath("not-found"),
    unauthorizedRedirect: memberProductsStatusPath("unauthorized"),
  })

  const now = new Date()
  const [allPlans, recoveryNotice, traffic, productPlan] = await Promise.all([
    getPublicPlans(),
    getSubscriptionRecoveryNotice(product.id),
    getTrafficWindow().catch((error) => {
      unstable_rethrow(error)
      return null
    }),
    prisma.product.findUniqueOrThrow({
      where: { id: product.id },
      select: {
        status: true,
        logo: true,
        tagline: true,
        category: { select: { name: true, slug: true } },
        categories: {
          select: { category: { select: { name: true, slug: true } } },
        },
        keywords: true,
        planGrants: {
          where: {
            status: "active",
            startsAt: { lte: now },
            OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          },
          select: {
            id: true,
            source: true,
            startsAt: true,
            expiresAt: true,
            createdAt: true,
            externalSubscriptionId: true,
            plan: {
              select: {
                id: true,
                name: true,
                slug: true,
                type: true,
                price: true,
                isDefault: true,
                boostForDays: true,
              },
            },
          },
        },
      },
    }),
  ])
  const activeGrant = resolveEffectivePlanGrant(
    productPlan.planGrants.filter((g) => !standaloneKind(g.plan.slug)),
  )
  const currentPlan = activeGrant?.plan ?? null
  const currentPlanPublic =
    allPlans.find((plan) => plan.id === currentPlan?.id) ??
    allPlans.find((plan) => plan.isDefault) ??
    null
  const hasActivePaidSubscription = Boolean(
    activeGrant?.externalSubscriptionId &&
    currentPlan &&
    currentPlan.type === "recurring_price" &&
    !currentPlan.isDefault &&
    (currentPlan.price ?? 0) > 0,
  )
  const boostEndsAt =
    currentPlan &&
    !currentPlan.isDefault &&
    currentPlan.type !== "recurring_price" &&
    activeGrant?.expiresAt
      ? activeGrant.expiresAt.toISOString()
      : null

  const productHref = memberProductPath(product.slug)
  const productUpgradeHref = memberProductUpgradePath(product.slug)
  const publicProductHref = productPath(product.slug)
  const categories = Array.from(
    new Map(
      [
        productPlan.category,
        ...productPlan.categories.map((c) => c.category),
      ].map((c) => [c.slug, c]),
    ).values(),
  )
  const targets = { categories, keywords: productPlan.keywords }
  const groupIds = allPlans.flatMap((plan) =>
    positionGroups(
      plan.slug,
      plan.features.filter((f) => f.enabled).map((f) => f.key),
      targets,
    ).flatMap((g) => g.options.map((o) => o.id)),
  )
  const inventory = await occupiedPositions(product.id, [...new Set(groupIds)])
  const query = await searchParams
  return (
    <div className="mx-auto w-full max-w-[1140px]">
      {recoveryNotice && (
        <SubscriptionRecoveryNotice message={recoveryNotice} />
      )}
      <ProductUpgradeProvisioning
        key={JSON.stringify([query.planId, query.nextPosition, inventory])}
        remaining={[query.nextPosition ?? []].flat().slice(0, 24)}
        activeExtras={productPlan.planGrants
          .filter((g) => standaloneKind(g.plan.slug))
          .map((g) => g.plan.id)}
        inventory={inventory}
        categories={categories}
        requestedId={query.planId}
        checkoutAttemptId={checkoutAttemptId(query.attempt)}
        plans={allPlans}
        product={{
          id: product.id,
          name: product.name,
          logo: productPlan.logo,
          tagline: productPlan.tagline,
          category: productPlan.category.name,
          keywords: productPlan.keywords,
          status: productPlan.status,
        }}
        traffic={traffic}
        redirectPath={productHref}
        errorRedirectPath={productUpgradeHref}
        currentPlan={currentPlanPublic}
        subscriptionLocked={hasActivePaidSubscription}
        assignedAt={activeGrant?.startsAt.toISOString() ?? null}
        boostEndsAt={boostEndsAt}
        productPublicPath={publicProductHref}
      />
    </div>
  )
}
