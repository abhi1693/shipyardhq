import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { requireSyncedMember } from "@/lib/server/syncUserFromClerk"
import { onboardingDestination } from "@/lib/auth/onboarding"
import { OnboardingForm } from "./form"

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{
    redirectTo?: string | string[]
    source?: string | string[]
  }>
}) {
  await connection()
  const { userId } = await auth.protect()
  const [user, params] = await Promise.all([
    requireSyncedMember(userId),
    searchParams,
  ])
  const target =
    typeof params.redirectTo === "string" ? params.redirectTo : undefined
  if (user.onboardedAt) redirect(onboardingDestination(target))

  return (
    <OnboardingForm
      firstName={user.firstName}
      redirectTo={target}
      fromNavbar={params.source === "navbar"}
    />
  )
}
