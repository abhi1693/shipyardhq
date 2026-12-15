import { notFound, redirect } from "next/navigation"
import { getProductForEditWizard } from "@/actions/products/actions"
import EditProductWizard from "@/components/pages/products/EditProductWizard"
import { isProductDraftStep } from "@/lib/productWizard/draft"
import { memberProductEditPath } from "@/lib/routes"
import { getProductWizardChoices } from "@/lib/server/catalog"

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ slug: string; step?: string }>
}) {
  const { slug, step = "configuration" } = await params
  if (!isProductDraftStep(step)) redirect(memberProductEditPath(slug))
  const [product, choices] = await Promise.all([
    getProductForEditWizard(slug, "slug"),
    getProductWizardChoices(),
  ])
  if (!product) notFound()
  return (
    <EditProductWizard
      key={product.id}
      product={product}
      step={step}
      {...choices}
    />
  )
}
