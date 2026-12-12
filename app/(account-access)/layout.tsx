import { AppClerkProvider } from "@/components/layout/clerk-provider"
import type { ReactNode } from "react"
import "../(auth)/auth.css"

export default function AccountAccessLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/images/shipyard-sailboat.avif"
        media="(min-width: 801px)"
        fetchPriority="high"
      />
      <AppClerkProvider>{children}</AppClerkProvider>
    </>
  )
}
