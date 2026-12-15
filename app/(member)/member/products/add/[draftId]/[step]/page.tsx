import { isLaunchDay, launchDay } from "@/lib/products/launch"
import { draftVerificationTxt } from "@/lib/products/verification"
import { connection } from "next/server"
import { auth } from "@clerk/nextjs/server"

import { notFound, redirect } from "next/navigation"

import { getProductWizardChoices } from "@/lib/server/catalog"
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
  searchParams: Promise<{ start?: string; panel?: string }>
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

  const [choices, query] = await Promise.all([
    getProductWizardChoices(),
    searchParams,
  ])
  const initialValues = mergeDraftPayload(draft.payload)
  const today = launchDay(new Date())
  if (
    !isLaunchDay(initialValues.launchDate) ||
    initialValues.launchDate < today
  )
    initialValues.launchDate = today
  const record = draftVerificationTxt(
    initialValues.websiteUrl,
    initialValues.verificationExpectedTxt,
  )
  if (record !== initialValues.verificationExpectedTxt) {
    initialValues.verificationExpectedTxt = record
    initialValues.verificationChecked = false
    initialValues.verificationSuccess = false
  }
  const initialPanel =
    query.panel === "category" || query.panel === "configuration"
      ? query.panel
      : undefined
  return (
    <ProductDraftStepForm
      key={draft.id}
      today={today}
      start={query.start === "1"}
      mode="member"
      draftId={draft.id}
      updatedAt={draft.updatedAt.toISOString()}
      productId={draft.productId}
      step={rawStep}
      initialValues={initialValues}
      {...choices}
      initialPanel={initialPanel}
    />
  )
}
