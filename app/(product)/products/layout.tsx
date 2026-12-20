import PublicHeader from "@/components/layout/headers/public-header"
import { buildSectionMetadata } from "@/lib/metadata"
import "../product-detail.css"

export const metadata = buildSectionMetadata()
export const ensureStatic = "prefetch"

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <PublicHeader />
      <div className="pt-16">{children}</div>
    </>
  )
}
