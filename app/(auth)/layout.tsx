import PublicHeader from "@/components/layout/headers/public-header"
import type { ReactNode } from "react"

import "./auth.css"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PublicHeader />
      <div className="pt-16 [&_main.min-h-screen]:min-h-[calc(100vh-4rem)]">
        {children}
      </div>
    </>
  )
}
