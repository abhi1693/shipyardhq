import prisma from "@/lib/prisma"
import { io } from "next/cache"
import { unstable_rethrow } from "next/navigation"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import type { Prisma } from "@/lib/vendor/prisma/client"

const defaultPlanSelect = {
  id: true,
  name: true,
  price: true,
  type: true,
  boostForDays: true,
  isDefault: true,
  assignments: {
    include: {
      feature: true,
    },
  },
} satisfies Prisma.PlanSelect

type PlanFeatureSummary = Prisma.PlanGetPayload<{
  select: typeof defaultPlanSelect
}>

async function getCachedDefaultPlanWithFeatures(): Promise<PlanFeatureSummary | null> {
  "use cache"
  applyCache([TAGS.plans], DEFAULT_TTL.slow)

  return prisma.plan.findFirst({
    where: { isDefault: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: defaultPlanSelect,
  })
}

/**
 * Fetch the default plan with feature assignments.
 * Cache the shared fallback independently from product records so free-product
 * metadata and detail reads do not repeat the same plan query.
 */
export async function getDefaultPlanWithFeatures(): Promise<PlanFeatureSummary | null> {
  await io()
  try {
    return (await getCachedDefaultPlanWithFeatures()) ?? null
  } catch (error) {
    unstable_rethrow(error)
    console.error("[plans] failed to load default plan with features", error)
    return null
  }
}

export async function getDefaultPlanName() {
  "use cache"
  applyCache([TAGS.plans], DEFAULT_TTL.slow)
  const plan = await prisma.plan.findFirst({
    where: { isDefault: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { name: true },
  })
  return plan?.name
}
