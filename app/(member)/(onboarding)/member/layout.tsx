import { Suspense, type ReactNode } from "react"
import OnboardingLoading from "./onboarding/loading"
import "../../../(auth)/auth.css"

export default function MemberOnboardingLayout({
  children,
}: {
  children: ReactNode
}) {
  return <Suspense fallback={<OnboardingLoading />}>{children}</Suspense>
}
