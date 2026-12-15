"use server"

import { auth } from "@clerk/nextjs/server"
import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import { getDefaultPlanName } from "@/lib/server/planDefaults"
import {
  getActiveUserByClerkId,
  INACTIVE_ACCOUNT_MESSAGE,
} from "@/lib/server/userStatus"
import { resolveEffectivePlanGrant } from "@/lib/products/effective-plan-grants"
import { redirect } from "next/navigation"
import { beginMemberCheckout } from "@/lib/server/memberCheckout"
import { purchaseErrorMessage } from "@/lib/pricing/checkout"
import { memberProductPath } from "@/lib/routes"
import { isStandalonePlacementPlan } from "@/lib/constants"
import { memberProductIndex } from "@/lib/server/memberProductList"
import { summarizeDraft } from "@/lib/productWizard/draft"
import {
  listingFilters,
  type ProductListQuery,
} from "@/lib/products/member-list"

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

export async function getUserProducts(params?: ProductListQuery) {
  const { userId } = await auth()
  if (!userId) throw new Error("Unauthenticated")
  const user = await getActiveUserByClerkId(userId)
  if (!user) throw new Error(INACTIVE_ACCOUNT_MESSAGE)

  const filters = listingFilters(params)
  const { items, published, drafts, scheduled, archived } =
    await memberProductIndex(user.id, filters)
  const all = published + drafts + scheduled + archived
  const totals = { published, draft: drafts, scheduled, archived }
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
  const launchDates = new Map(
    items.map(({ id, launchDate }) => [id, launchDate]),
  )
  const listings = listed.map(({ product, plan }) => ({
    ...product,
    launchDate: launchDates.get(product.id),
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

export async function choosePlanForCheckout(
  context: { productId: string; attemptId: string },
  data: FormData,
) {
  const { userId } = await auth()
  const user = userId && (await getActiveUserByClerkId(userId))
  if (!user) return { error: "Sign in again to continue." }
  const result = await beginMemberCheckout(user, context, data).catch(() => {
    console.error("Could not start member checkout")
    return { error: "checkout_init_failed" }
  })
  if ("error" in result) return { error: purchaseErrorMessage(result.error) }
  if ("scheduled" in result) redirect(memberProductPath(result.scheduled))
  if ("published" in result)
    redirect(memberProductPath(result.published) + "?upgraded=1")
  if ("portalUrl" in result) redirect(result.portalUrl)
  return result
}
