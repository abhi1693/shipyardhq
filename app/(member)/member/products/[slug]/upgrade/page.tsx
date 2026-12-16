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
import { getLaunchSummary } from "@/lib/server/productLaunches"
import { earliestLaunchDay, isLaunchDay } from "@/lib/products/launch"
import { getMemberUpgradeProduct } from "@/lib/server/memberUpgrade"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"
import { memberProductPath, memberProductsStatusPath } from "@/lib/routes"
import { ProductUpgradeProvisioning } from "@/components/templates/member/products/ProductUpgradeProvisioning"
import { resolveEffectivePlanGrant } from "@/lib/products/effective-plan-grants"
export default async function ProductUpgradePage({
  params,
  searchParams,
}: {
  searchParams: Promise<{
    relaunch?: string | string[]
    launchDate?: string | string[]
    attempt?: string | string[]
    planId?: string | string[]
    nextPosition?: string | string[]
  }>
  params: Promise<{ slug: string }>
}) {
  await connection()
  const { userId } = await auth.protect()
  const [{ slug }, query, user] = await Promise.all([
    params,
    searchParams,
    getActiveUserByClerkId(userId),
  ])
  if (!user) redirect(memberProductsStatusPath("unauthorized"))
  const product = await getMemberUpgradeProduct(slug, user.id)
  if (!product) redirect(memberProductsStatusPath("not-found"))
  const productHref = memberProductPath(product.slug)
  if (product.status === "archived") redirect(productHref)

  const relaunch = query.relaunch === "1"
  const [plans, recoveryNotice, traffic, launch] = await Promise.all([
    getPublicPlans(),
    getSubscriptionRecoveryNotice(product.id),
    getTrafficWindow().catch((error) => {
      unstable_rethrow(error)
      return null
    }),
    relaunch || product.status === "draft"
      ? getLaunchSummary(product.id)
      : null,
  ])
  if (
    launch &&
    (launch.scheduled ||
      (relaunch ? !launch.lastLaunch || launch.hasCredit : launch.lastLaunch))
  )
    redirect(productHref)
  if (
    relaunch &&
    (!launch ||
      !isLaunchDay(query.launchDate) ||
      query.launchDate < earliestLaunchDay(launch.today, launch.lastLaunch))
  )
    redirect(productHref)
  const launchDate =
    launch && isLaunchDay(query.launchDate) && query.launchDate >= launch.today
      ? query.launchDate
      : launch?.today
  const allPlans = plans.map((plan) => ({
    ...plan,
    features: plan.features.filter((f) => f.enabled),
  }))
  const activeGrant = resolveEffectivePlanGrant(
    product.planGrants.filter((g) => !standaloneKind(g.plan.slug)),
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

  const categories = Array.from(
    new Map(
      [product.category, ...product.categories.map((c) => c.category)].map(
        (c) => [c.slug, c],
      ),
    ).values(),
  )
  const targets = { categories, keywords: product.keywords }
  const groupIds = new Set(
    allPlans.flatMap((plan) =>
      positionGroups(
        plan.slug,
        plan.features.filter((f) => f.enabled).map((f) => f.key),
        targets,
      ).flatMap((g) => g.options.map((o) => o.id)),
    ),
  )
  const inventory = groupIds.size
    ? await occupiedPositions(product.id, [...groupIds])
    : { own: [], taken: [] }
  const requestedId = Array.isArray(query.planId) ? "unavailable" : query.planId
  const remaining = [query.nextPosition ?? []]
    .flat()
    .slice(0, 24)
    .filter((slot) => groupIds.has(slot))
  return (
    <div>
      {recoveryNotice && (
        <SubscriptionRecoveryNotice message={recoveryNotice} />
      )}
      <ProductUpgradeProvisioning
        key={JSON.stringify([
          product.id,
          requestedId,
          remaining,
          inventory,
          launchDate,
        ])}
        relaunch={relaunch}
        today={launch?.today}
        initialDay={launchDate}
        remaining={remaining}
        activeExtras={product.planGrants
          .filter((g) => standaloneKind(g.plan.slug))
          .map((g) => g.plan.id)}
        inventory={inventory}
        categories={categories}
        requestedId={requestedId}
        checkoutAttemptId={checkoutAttemptId(query.attempt)}
        plans={allPlans}
        product={{
          id: product.id,
          name: product.name,
          logo: product.logo,
          tagline: product.tagline,
          category: product.category.name,
          keywords: product.keywords,
          status: product.status,
        }}
        traffic={traffic}
        redirectPath={productHref}
        currentPlan={currentPlanPublic}
        subscriptionLocked={hasActivePaidSubscription}
        assignedAt={activeGrant?.startsAt.toISOString() ?? null}
        boostEndsAt={boostEndsAt}
      />
    </div>
  )
}
