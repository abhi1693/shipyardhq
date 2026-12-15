import "server-only"

import type { User as ClerkUser } from "@clerk/backend"
import { cache } from "react"
import prisma from "@/lib/prisma"
import { getClerkUserByIdCached } from "@/lib/server/clerkUsers"
import {
  invalidateActiveUserCache,
  loadActiveUser,
  requireActiveUserOrRedirect,
} from "@/lib/server/userStatus"

// The member layout and index can render concurrently in the same request.
export const requireSyncedMember = cache(async (clerkId: string) => {
  const [user, existing] = await Promise.all([
    getClerkUserByIdCached(clerkId),
    loadActiveUser(clerkId),
  ])
  if (user.id !== clerkId) throw new Error("Clerk user identity mismatch.")

  const profile = memberProfile(user)
  if (
    existing &&
    existing.email === profile.email &&
    existing.firstName === profile.firstName &&
    existing.lastName === profile.lastName
  )
    return existing
  await syncUserFromClerk(user)
  return requireActiveUserOrRedirect(clerkId)
})

function memberProfile(user: ClerkUser) {
  // Cached Clerk users are plain objects without the primaryEmailAddress getter.
  const primary = user.primaryEmailAddressId
    ? user.emailAddresses.find(({ id }) => id === user.primaryEmailAddressId)
    : user.emailAddresses[0]
  const email = primary?.emailAddress
  if (!email) throw new Error("Clerk user email is required but missing.")

  return {
    email,
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
  }
}

export async function syncUserFromClerk(user: ClerkUser) {
  const clerkId = user.id
  const profile = memberProfile(user)
  // Email can change. Never reassign an existing account by email.
  const synced = await prisma.user.upsert({
    where: { clerkId },
    update: profile,
    create: { clerkId, ...profile },
    select: { id: true },
  })

  await invalidateActiveUserCache(clerkId)
  return synced
}
