import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { requireSyncedMember } from "@/lib/server/syncUserFromClerk"
import { MEMBER_ONBOARDING_PATH, MEMBER_OVERVIEW_PATH } from "@/lib/routes"

type MemberIndexPageSearchParams = {
  redirectTo?: string | string[]
  source?: string | string[]
}

export default async function MemberIndexPage({
  searchParams,
}: {
  searchParams?: Promise<MemberIndexPageSearchParams | undefined>
}) {
  await connection()

  const resolvedSearchParams = await searchParams

  const { userId } = await auth.protect()
  const activeUser = await requireSyncedMember(userId)

  if (activeUser.onboardedAt) {
    redirect(MEMBER_OVERVIEW_PATH)
  }

  const redirectToValue = resolvedSearchParams?.redirectTo
  const redirectSourceValue = resolvedSearchParams?.source

  const redirectToParam = Array.isArray(redirectToValue)
    ? redirectToValue[0]
    : redirectToValue
  const redirectSourceParam = Array.isArray(redirectSourceValue)
    ? redirectSourceValue[0]
    : redirectSourceValue

  const onboardingSearch = new URLSearchParams()
  if (redirectToParam) {
    onboardingSearch.set("redirectTo", redirectToParam)
  }
  if (redirectSourceParam) {
    onboardingSearch.set("source", redirectSourceParam)
  }

  const onboardingDestination = onboardingSearch.toString()
    ? `${MEMBER_ONBOARDING_PATH}?${onboardingSearch.toString()}`
    : MEMBER_ONBOARDING_PATH

  redirect(onboardingDestination)
}
