import { recentMemberDrafts } from "@/actions/product-drafts/actions"
import { auth } from "@clerk/nextjs/server"

import ProductDraftStarter from "@/components/pages/products/ProductDraftStarter"

export default async function AddProductPage({
  searchParams,
}: {
  searchParams: Promise<{ websiteUrl?: string | string[] }>
}) {
  await auth.protect()

  const { websiteUrl } = await searchParams
  return (
    <ProductDraftStarter
      key={typeof websiteUrl === "string" ? websiteUrl : ""}
      mode="member"
      drafts={websiteUrl ? [] : await recentMemberDrafts()}
      websiteUrl={typeof websiteUrl === "string" ? websiteUrl : undefined}
    />
  )
}
