import { redirect } from "next/navigation"
import { requireManageableProduct } from "@/lib/server/productAccess"
import { memberProductDeletePath, memberProductsStatusPath } from "@/lib/routes"

// Keep older links working. Only the confirmation on the listing can delete it.
export default async function DeleteMemberProductPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { product } = await requireManageableProduct(slug, {
    missingRedirect: memberProductsStatusPath("not-found"),
  })
  redirect(memberProductDeletePath(product.slug))
}
