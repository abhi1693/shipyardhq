"use server"

import { auth } from "@clerk/nextjs/server"
import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import {
  getActiveUserByClerkId,
  INACTIVE_ACCOUNT_MESSAGE,
} from "@/lib/server/userStatus"
import { memberProductIndex } from "@/lib/server/memberProductList"
import { summarizeDraft } from "@/lib/productWizard/draft"
import {
  listingFilters,
  type ProductListQuery,
} from "@/lib/products/member-list"

export async function getUserProducts(params?: ProductListQuery) {
  const { userId } = await auth()
  if (!userId) throw new Error("Unauthenticated")
  const user = await getActiveUserByClerkId(userId)
  if (!user) throw new Error(INACTIVE_ACCOUNT_MESSAGE)

  const filters = listingFilters(params)
  const { items, ...totals } = await memberProductIndex(user.id, filters)
  const total = totals[filters.status ?? "all"]
  const ids = items.filter((item) => !item.working).map((item) => item.id)
  const draftIds = items.filter((item) => item.working).map((item) => item.id)
  const where = { userId: user.id, id: { in: ids } }
  const summary = {
    id: true,
    slug: true,
    name: true,
    logo: true,
    status: true,
    websiteUrl: true,
    updatedAt: true,
    category: { select: { name: true } },
  } satisfies Prisma.ProductSelect
  const [products, working] = await Promise.all([
    !ids.length
      ? []
      : prisma.product.findMany({
          where,
          select: {
            ...summary,
            verification: { select: { isVerified: true } },
            analytics: { select: { websiteClicks: true } },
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
  const launchDates = new Map(
    items.map(({ id, launchDate }) => [id, launchDate]),
  )
  const listings = products.map((product) => ({
    ...product,
    launchDate: launchDates.get(product.id),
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
