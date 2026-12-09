import { SiteSearchButton } from "@/components/molecules/SiteSearch"
import type { ReactNode } from "react"

import "./auth.css"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="site-auth-search">
        <SiteSearchButton />
      </div>
      {children}
    </>
  )
}
