import { connection } from "next/server"
import { auth } from "@clerk/nextjs/server"

import { notFound, redirect } from "next/navigation"

import { getAlternativeProducts, getCategories } from "@/lib/server/catalog"
import { getProductDraftForCurrentUser } from "@/actions/product-drafts/actions"
import ProductDraftStepForm from "@/components/pages/products/ProductDraftStepForm"
import {
  isProductDraftStep,
  mergeDraftPayload,
  productDraftStepPath,
} from "@/lib/productWizard/draft"

export default async function MemberProductDraftStepPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>
  params: Promise<{ draftId: string; step: string }>
}) {
  await connection()
  await auth.protect()

  const { draftId, step: rawStep } = await params
  if (!isProductDraftStep(rawStep)) {
    redirect(productDraftStepPath("member", draftId, "configuration"))
  }

  const draft = await getProductDraftForCurrentUser(draftId, "member")
  if (!draft) return notFound()

  const [categories, alternatives, query] = await Promise.all([
    getCategories({ orderBy: { name: "asc" } }),
    getAlternativeProducts({
      select: { id: true, slug: true, name: true, websiteUrl: true },
      orderBy: { name: "asc" },
    }),
    searchParams,
  ])
  return (
    <ProductDraftStepForm
      key={draft.id}
      start={query.start === "1"}
      mode="member"
      draftId={draft.id}
      productId={draft.productId}
      step={rawStep}
      initialValues={mergeDraftPayload(draft.payload)}
      categories={categories}
      alternatives={alternatives}
    />
  )
}
