import { getRecentMemberDrafts } from "@/actions/product-drafts/actions"
import { auth } from "@clerk/nextjs/server"

import ProductDraftStarter from "@/components/pages/products/ProductDraftStarter"

export default async function AddProductPage({
  searchParams,
}: {
  searchParams: Promise<{ websiteUrl?: string | string[] }>
}) {
  await auth.protect()

  const { websiteUrl: query } = await searchParams
  const websiteUrl =
    typeof query === "string" ? query.trim() || undefined : undefined
  return (
    <ProductDraftStarter
      key={websiteUrl ?? ""}
      mode="member"
      drafts={websiteUrl ? [] : await getRecentMemberDrafts()}
      websiteUrl={websiteUrl}
    />
  )
}
