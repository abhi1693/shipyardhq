"use server"

import { auth } from "@clerk/nextjs/server"
import { redirect, RedirectType } from "next/navigation"
import prisma from "@/lib/prisma"
import { onboardingDestination } from "@/lib/auth/onboarding"
import { HEARD_FROM_LABELS } from "@/lib/onboardingSources"
import {
  invalidateActiveUserCache,
  INACTIVE_ACCOUNT_MESSAGE,
} from "@/lib/server/userStatus"
import { revalidateUser } from "@/lib/cache/revalidate"

export async function completeOnboarding(
  redirectTo: string | undefined,
  fromNavbar: boolean,
  _previous: string,
  formData: FormData,
): Promise<string> {
  const { userId } = await auth()
  if (!userId) return "Sign in again to finish setup."
  if (!(formData instanceof FormData))
    return "Check your answers and try again."
  const [roleIntent, extraIntent] = formData.getAll("roleIntent")
  const [heardFrom, extraSource] = formData.getAll("heardFrom")
  if (
    extraIntent !== undefined ||
    (roleIntent !== "launch-product" && roleIntent !== "explore")
  ) {
    return "Choose what you’d like to do first."
  }
  if (
    extraSource !== undefined ||
    typeof heardFrom !== "string" ||
    !Object.hasOwn(HEARD_FROM_LABELS, heardFrom)
  ) {
    return "Choose how you heard about us."
  }

  try {
    // Only the first submission records answers, even across multiple tabs.
    const [updated] = await prisma.user.updateManyAndReturn({
      where: { clerkId: userId, status: "active", onboardedAt: null },
      data: { roleIntent, heardFrom, onboardedAt: new Date() },
      select: { id: true },
    })
    if (updated) {
      await invalidateActiveUserCache(userId)
      revalidateUser(updated.id)
    } else {
      const active = await prisma.user.findFirst({
        where: {
          clerkId: userId,
          status: "active",
          onboardedAt: { not: null },
        },
        select: { id: true },
      })
      if (!active) return INACTIVE_ACCOUNT_MESSAGE
    }
  } catch {
    return "We couldn’t save your answers. Please try again."
  }

  redirect(
    onboardingDestination(
      typeof redirectTo === "string" ? redirectTo : undefined,
      roleIntent,
      fromNavbar === true,
    ),
    RedirectType.replace,
  )
}
