import { cookies, headers } from "next/headers"
import { Suspense } from "react"
import { Skeleton } from "@/components/atoms/skeleton"
import { WorkspaceSkeleton } from "@/components/templates/member/MemberLoading"
import { SidebarInset, SidebarProvider } from "@/components/atoms/sidebar"
import { AppClerkProvider } from "@/components/layout/clerk-provider"
import PrivateHeader from "@/components/layout/headers/private-header"
import AppSidebar, { BillingButton } from "@/components/layout/sidebar"
import { auth } from "@clerk/nextjs/server"
import { canOpenDodoBillingPortalByEmail } from "@/lib/dodoCustomerPortal"
import MemberFooter from "@/components/layout/footers/member-footer"
import { SIDEBAR_COOKIE_NAME } from "@/lib/ui/sidebar"
import { IS_PROD } from "@/lib/constants"
import { requireSyncedMember } from "@/lib/server/syncUserFromClerk"
import { buildSectionMetadata } from "@/lib/metadata"
import { onboardingDestination } from "@/lib/auth/onboarding"
import { MEMBER_ONBOARDING_PATH, MEMBER_OVERVIEW_PATH } from "@/lib/routes"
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
    <Suspense fallback={<WorkspaceSkeleton />}>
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
    const url = URL.parse(headerList.get("x-clerk-clerk-url") ?? "")
    const target = onboardingDestination(
      url
        ? url.pathname + url.search
        : (headerList.get("next-url") ?? undefined),
    )
    if (target === MEMBER_OVERVIEW_PATH) redirect(MEMBER_ONBOARDING_PATH)
    redirect(
      `${MEMBER_ONBOARDING_PATH}?${new URLSearchParams({ redirectTo: target })}`,
    )
  }

  const sidebarOpen =
    (await cookies()).get(SIDEBAR_COOKIE_NAME)?.value !== "false"
  return (
    <AppClerkProvider>
      <PurchasePlanToast />
      <SidebarProvider defaultOpen={sidebarOpen} className="member-shell">
        <a
          href="#member-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:p-3"
        >
          Skip to content
        </a>
        <AppSidebar
          billing={
            <Suspense
              fallback={
                <Skeleton className="mx-3 my-3.5 h-3.5 w-20 max-w-full bg-white/20 group-data-[collapsible=icon]:w-4" />
              }
            >
              <BillingNavigation email={activeUser.email} />
            </Suspense>
          }
        />
        <SidebarInset className="member-workspace min-w-0">
          <PrivateHeader
            email={activeUser.email}
            displayName={[activeUser.firstName, activeUser.lastName]
              .filter(Boolean)
              .join(" ")}
          />
          <div
            id="member-content"
            tabIndex={-1}
            className="w-full min-w-0 flex-1 scroll-mt-16 p-4 outline-none md:p-6"
          >
            {children}
          </div>
          <MemberFooter />
        </SidebarInset>
      </SidebarProvider>
    </AppClerkProvider>
  )
}

// The rest of the workspace does not depend on the billing provider.
async function BillingNavigation({ email }: { email: string | null }) {
  if (!email || (IS_PROD && process.env.DODO_ENV?.trim() === "test_mode"))
    return null
  return (await canOpenDodoBillingPortalByEmail(email)) ? (
    <BillingButton />
  ) : null
}
