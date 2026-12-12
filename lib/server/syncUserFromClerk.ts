import "server-only"

import type { User as ClerkUser } from "@clerk/backend"
import { cache } from "react"
import prisma from "@/lib/prisma"
import { getClerkUserByIdCached } from "@/lib/server/clerkUsers"
import {
  invalidateActiveUserCache,
  requireActiveUserOrRedirect,
} from "@/lib/server/userStatus"

// The member layout and index can render concurrently in the same request.
export const requireSyncedMember = cache(async (clerkId: string) => {
  const user = await getClerkUserByIdCached(clerkId)
  if (user.id !== clerkId) throw new Error("Clerk user identity mismatch.")

  await syncUserFromClerk(user)
  return requireActiveUserOrRedirect(clerkId)
})

export async function syncUserFromClerk(user: ClerkUser) {
  const clerkId = user.id
  // Cached Clerk users are plain objects without the primaryEmailAddress getter.
  const primary = user.primaryEmailAddressId
    ? user.emailAddresses.find(({ id }) => id === user.primaryEmailAddressId)
    : user.emailAddresses[0]
  const email = primary?.emailAddress
  if (!email) throw new Error("Clerk user email is required but missing.")

  const profile = {
    email,
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
  }
  // Email can change. Never reassign an existing account by email.
  await prisma.user.upsert({
    where: { clerkId },
    update: profile,
    create: { clerkId, ...profile },
    select: { id: true },
  })

  await invalidateActiveUserCache(clerkId)
}
