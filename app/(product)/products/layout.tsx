import { buildSectionMetadata } from "@/lib/metadata"
import "../product-detail.css"

export const metadata = buildSectionMetadata()
export const ensureStatic = "prefetch"

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
