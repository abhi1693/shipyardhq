import { connection } from "next/server"
import { auth } from "@clerk/nextjs/server"

import { Suspense } from "react"

import { MemberProductsPageContent } from "@/components/templates/member/products/page-content"
import { buildPageMetadata } from "@/lib/metadata"

export const metadata = buildPageMetadata({
  title: "Products",
  description: "Manage your products, chart growth, and track performance.",
})

export default async function MemberProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ planId?: string }>
}) {
  await connection()
  await auth.protect()
  const { planId } = await searchParams

  return (
    <Suspense fallback={null}>
      <MemberProductsPageContent planId={planId} />
    </Suspense>
  )
}
