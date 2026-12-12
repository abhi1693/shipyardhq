import { headers } from "next/headers"
import { Suspense } from "react"
import { SidebarInset, SidebarProvider } from "@/components/atoms/sidebar"
import { AppClerkProvider } from "@/components/layout/clerk-provider"
import PrivateHeader from "@/components/layout/headers/private-header"
import AppSidebar from "@/components/layout/sidebar"
import { auth } from "@clerk/nextjs/server"
import PageContainer from "@/components/layout/page-container"
import { canOpenDodoBillingPortalByEmail } from "@/lib/dodoCustomerPortal"
import MemberFooter from "@/components/layout/footers/member-footer"
import { IS_PROD } from "@/lib/constants"
import { requireSyncedMember } from "@/lib/server/syncUserFromClerk"
import { buildSectionMetadata } from "@/lib/metadata"
import { MEMBER_ONBOARDING_PATH, MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import PurchasePlanToast from "@/components/molecules/PurchasePlanToast"
import "./member.css"

export const metadata = buildSectionMetadata({ section: "Member" })

export default function MemberLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={null}>
      <MemberGate>{children}</MemberGate>
    </Suspense>
  )
}

async function MemberGate({ children }: { children: React.ReactNode }) {
  await connection()

  const { userId } = await auth.protect()
  const activeUser = await requireSyncedMember(userId)

  if (!activeUser.onboardedAt) {
    const headerList = await headers()
    const nextUrl = headerList.get("next-url") ?? ""
    const requestUrl = URL.parse(headerList.get("x-clerk-clerk-url") ?? "")
    const websiteUrl = requestUrl?.searchParams.get("websiteUrl")
    let safeRedirectTarget =
      nextUrl.startsWith("/") && !nextUrl.startsWith("//") ? nextUrl : ""
    if (requestUrl?.pathname === MEMBER_PRODUCTS_ADD_PATH && websiteUrl) {
      safeRedirectTarget = `${MEMBER_PRODUCTS_ADD_PATH}?${new URLSearchParams({ websiteUrl })}`
    }
    const isOnboardingUrl = safeRedirectTarget.startsWith(
      MEMBER_ONBOARDING_PATH,
    )
    const search = new URLSearchParams()
    if (safeRedirectTarget && !isOnboardingUrl) {
      search.set("redirectTo", safeRedirectTarget)
    }

    const onboardingDestination = search.toString()
      ? `${MEMBER_ONBOARDING_PATH}?${search.toString()}`
      : MEMBER_ONBOARDING_PATH

    redirect(onboardingDestination)
  }

  const isBillingPortalEnvEnabled = !(
    IS_PROD && (process.env.DODO_ENV?.trim() || "") === "test_mode"
  )

  let hasBillingPortal = false
  if (activeUser?.email) {
    hasBillingPortal = await canOpenDodoBillingPortalByEmail(activeUser.email)
  }

  const shouldShowBillingPortal = isBillingPortalEnvEnabled && hasBillingPortal

  return (
    <AppClerkProvider>
      <PurchasePlanToast />
      <SidebarProvider className="member-shell">
        <AppSidebar showBillingPortal={shouldShowBillingPortal} />
        <SidebarInset className="member-workspace min-w-0">
          <PrivateHeader
            email={activeUser.email}
            displayName={[activeUser.firstName, activeUser.lastName]
              .filter(Boolean)
              .join(" ")}
          />
          <div className="flex-1">
            <PageContainer>{children}</PageContainer>
          </div>
          <MemberFooter />
        </SidebarInset>
      </SidebarProvider>
    </AppClerkProvider>
  )
}
