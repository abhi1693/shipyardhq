import prisma from "@/lib/prisma"
import { isStandalonePlacementPlan } from "@/lib/constants"
import { getDiscountedPriceCents } from "@/lib/pricing/offer"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { PlanType } from "@/lib/vendor/prisma/client"
import type { Prisma } from "@/lib/vendor/prisma/client"

export type PublicPlan = Awaited<ReturnType<typeof getPublicPlans>>[number]

const planSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  type: true,
  price: true,
  discount: true,
  boostForDays: true,
  isDefault: true,
  externalId: true,
  paymentFrequencyCount: true,
  paymentFrequencyInterval: true,
  subscriptionPeriodCount: true,
  subscriptionPeriodInterval: true,
  assignments: {
    select: {
      featureId: true,
      enabled: true,
      isExperimental: true,
    },
  },
  _count: { select: { products: true } },
} satisfies Prisma.PlanSelect

type PlanWithAssignments = Prisma.PlanGetPayload<{
  select: typeof planSelect
}>

const planFeatureSelect = {
  id: true,
  name: true,
  displayName: true,
  key: true,
  description: true,
} satisfies Prisma.PlanFeatureSelect

type PlanFeatureRecord = Prisma.PlanFeatureGetPayload<{
  select: typeof planFeatureSelect
}>

async function getPublicPlansCached(type?: PlanType) {
  "use cache"
  applyCache([TAGS.plans], DEFAULT_TTL.slow)

  const planRecordsRaw = await prisma.plan.findMany({
    where: type ? { type } : undefined,
    orderBy: [{ price: "asc" }],
    select: planSelect,
  })

  const allFeaturesRaw = await prisma.planFeature.findMany({
    select: planFeatureSelect,
    orderBy: { name: "asc" },
  })

  const planRecords = planRecordsRaw as unknown as PlanWithAssignments[]
  const allFeatures = allFeaturesRaw as unknown as PlanFeatureRecord[]

  return planRecords.map((p) => {
    const assigned = new Map(
      p.assignments.map((a) => [
        a.featureId,
        { enabled: a.enabled, isExperimental: a.isExperimental },
      ]),
    )

    const features = allFeatures.map((f) => {
      const a = assigned.get(f.id)
      return {
        id: f.id,
        name: f.name,
        displayName: f.displayName,
        key: f.key,
        description: f.description,
        enabled: a ? a.enabled : false,
        isExperimental: a ? a.isExperimental : false,
      }
    })

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      type: p.type,
      price: p.price,
      discount: p.discount,
      boostForDays: p.boostForDays ?? 1,
      isDefault: p.isDefault,
      externalId: p.externalId,
      paymentFrequencyCount: p.paymentFrequencyCount ?? undefined,
      paymentFrequencyInterval: p.paymentFrequencyInterval ?? undefined,
      subscriptionPeriodCount: p.subscriptionPeriodCount ?? undefined,
      subscriptionPeriodInterval: p.subscriptionPeriodInterval ?? undefined,
      priceSuffix:
        p.type === "recurring_price" && p.paymentFrequencyInterval
          ? (() => {
              const c = p.paymentFrequencyCount ?? 1
              const i = String(p.paymentFrequencyInterval)
              const human = c === 1 ? i : `${c} ${i}s`
              return `per ${human}`
            })()
          : undefined,
      productCount: p._count.products,
      features,
    }
  })
}

export async function getPublicPlans(opts?: { type?: PlanType }) {
  return getPublicPlansCached(opts?.type)
}

export async function getListingStartingPrice() {
  "use cache"
  applyCache([TAGS.plans], DEFAULT_TTL.slow)
  const plans = await prisma.plan.findMany({
    where: { isDefault: false, price: { gt: 0 } },
    select: { slug: true, price: true, discount: true },
  })
  const prices = plans
    .filter(({ slug }) => !isStandalonePlacementPlan(slug))
    .map(getDiscountedPriceCents)
  return prices.length ? Math.min(...prices) : null
}
