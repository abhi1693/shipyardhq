import { notFound, redirect } from "next/navigation"
import { generateVerificationTxtFromWebsite } from "@/lib/products/verification"
import { getProductForEditWizard } from "@/actions/products/actions"
import EditProductWizard from "@/components/pages/products/EditProductWizard"
import { isProductDraftStep } from "@/lib/productWizard/draft"
import { memberProductEditPath } from "@/lib/routes"

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ slug: string; step?: string }>
}) {
  const { slug, step = "configuration" } = await params
  if (!isProductDraftStep(step)) redirect(memberProductEditPath(slug))
  const product = await getProductForEditWizard(slug, "slug")
  if (!product) notFound()
  product.verification ??= {
    isVerified: false,
    verificationTxt: generateVerificationTxtFromWebsite(product.websiteUrl),
  }
  return <EditProductWizard key={product.id} product={product} step={step} />
}
