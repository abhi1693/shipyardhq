import "./layout.css"
import PublicHeader from "@/components/layout/headers/public-header"
import PublicFooter from "@/components/layout/footers/public-footer"
import { buildSectionMetadata } from "@/lib/metadata"
import { SEARCH_PAGE_TYPE } from "@/lib/site-search"

export const metadata = {
  ...buildSectionMetadata(),
  other: { [SEARCH_PAGE_TYPE]: "Directory" },
}
// Public navigation must not run database or session work just to prefetch.
export const ensureStatic = "prefetch"

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div data-public-layout className="flex min-h-screen flex-col bg-[#f5f7fb]">
      <PublicHeader />
      <main className="flex-1 pt-16">{children}</main>
      <PublicFooter />
    </div>
  )
}
