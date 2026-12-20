"use server"

import { auth, clerkClient, reverificationError } from "@clerk/nextjs/server"

import { refreshHomepageFeedCache } from "@/lib/server/homepage/feed"
import { deleteBlobPrefix } from "@/lib/blob"
import {
  revalidateCategories,
  revalidateLeaderboard,
  revalidateProducts,
  revalidateUsers,
  revalidateUser,
} from "@/lib/cache/revalidate"
import prisma from "@/lib/prisma"
import { invalidateProductAnalyticsRecordCache } from "@/lib/server/analytics/productAnalytics"
import { dispatchEventAsync } from "@/lib/server/events"
import { APP_EVENTS } from "@/lib/server/events/constants"
import { invalidateSearchSuggestionsCache } from "@/lib/server/search/suggestions-cache"
import { refreshClerkUser, invalidateClerkUser } from "@/lib/server/clerkUsers"
import { syncUserFromClerk } from "@/lib/server/syncUserFromClerk"
import { invalidateActiveUserCache } from "@/lib/server/userStatus"

async function refreshDeletedAccountCaches(productIds: string[]) {
  revalidateUsers()

  if (!productIds.length) {
    return
  }

  revalidateProducts()
  revalidateCategories()
  revalidateLeaderboard()

  productIds.forEach((productId) => {
    dispatchEventAsync(
      APP_EVENTS.PRODUCT_DELETED,
      { productId },
      { context: { productId } },
    )
  })

  await Promise.allSettled([
    refreshHomepageFeedCache(),
    invalidateSearchSuggestionsCache("account.deleted"),
    ...productIds.map((productId) =>
      invalidateProductAnalyticsRecordCache(productId, "account.deleted"),
    ),
  ])
}

export async function refreshMemberProfileAction() {
  const { userId } = await auth.protect()
  const current = await refreshClerkUser(userId)
  if (current.id !== userId) throw new Error("Unable to refresh this profile.")
  const updated = await syncUserFromClerk(current)
  revalidateUser(updated.id)
}

export async function deleteCurrentMemberAccountAction(email: string) {
  const { userId: clerkId, has } = await auth()

  if (!clerkId) {
    return { error: "Not authenticated" }
  }

  if (typeof email !== "string" || !email.trim()) {
    return { error: "Enter your primary email address." }
  }
  if (!has({ reverification: "strict" })) return reverificationError("strict")

  const identity = { clerkId, status: "active" as const, email: email.trim() }
  try {
    const user = await prisma.user.findUnique({
      where: identity,
      select: { id: true, products: { select: { id: true } } },
    })
    if (!user)
      return {
        error: "Enter your current primary email address to confirm deletion.",
      }

    const client = await clerkClient()
    await prisma.$transaction(
      async (tx) => {
        await tx.product.deleteMany({ where: { userId: user.id } })
        await tx.user.delete({ where: { id: user.id, ...identity } })
        // A rejected identity deletion must roll back the listings as well.
        await client.users.deleteUser(clerkId)
      },
      { timeout: 15000 },
    )

    // Account deletion includes unfinished drafts and their uploaded media.
    const cleanup = await Promise.allSettled([
      invalidateActiveUserCache(clerkId),
      invalidateClerkUser(clerkId),
      deleteBlobPrefix(`${clerkId}/products/`),
      refreshDeletedAccountCaches(user.products.map((product) => product.id)),
    ])
    for (const task of cleanup)
      if (task.status === "rejected")
        console.error("[member.account.delete] Cleanup failed", {
          userId: user.id,
        })
    return { success: true }
  } catch {
    return { error: "We couldn’t delete your account. Please try again." }
  }
}
