import { Suspense, type ReactNode } from "react"
import "../../../(auth)/auth.css"

export default function MemberOnboardingLayout({
  children,
}: {
  children: ReactNode
}) {
  return <Suspense fallback={null}>{children}</Suspense>
}
