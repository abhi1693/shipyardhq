import { connection } from "next/server"
import { auth } from "@clerk/nextjs/server"

import { MemberProductsPageContent } from "@/components/templates/member/products/page-content"
import type { ProductListQuery } from "@/lib/products/member-list"
import { buildPageMetadata } from "@/lib/metadata"

export const metadata = buildPageMetadata({
  title: "Products",
  description: "Manage your products, chart growth, and track performance.",
})

export default async function MemberProductsPage({
  searchParams,
}: {
  searchParams: Promise<ProductListQuery>
}) {
  await connection()
  await auth.protect()
  return <MemberProductsPageContent query={await searchParams} />
}
