"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeft, ArrowRight, Rocket } from "lucide-react"
import { FormProvider, useForm } from "react-hook-form"
import { toast } from "sonner"

import { updateProductAction } from "@/actions/products/actions"
import { Button } from "@/components/atoms/button"
import Step1 from "@/app/(member)/member/products/shared/step1"
import Step2 from "@/app/(member)/member/products/shared/step2"
import Step3 from "@/app/(member)/member/products/shared/step3"
import Step4 from "@/app/(member)/member/products/shared/step4"
import Step5 from "@/app/(member)/member/products/shared/step5"
import {
  getNextProductDraftStep,
  getPreviousProductDraftStep,
  PRODUCT_DRAFT_STEP_META,
  PRODUCT_DRAFT_STEPS,
  productDraftStepSchemas,
  type ProductDraftStep,
} from "@/lib/productWizard/draft"
import { PLATFORMS } from "@/lib/productWizard/constants"
import {
  getInitialValuesFromProduct,
  toUpdatePayload,
} from "@/lib/productWizard/mappers"
import {
  editProductSchema,
  type ProductWizardInputEdit,
} from "@/lib/productWizard/schema"
import { memberProductPath } from "@/lib/routes"
import { ProductStepNav } from "@/components/molecules/ProductStepNav"
import type {
  ProductForEditWizard,
  ProductWizardAlternativeOption,
  ProductWizardCategoryOption,
} from "@/types/product-wizard"

type EditProductValues = ProductWizardInputEdit

const PRODUCT_DRAFT_STEP_FIELDS: Record<ProductDraftStep, readonly string[]> = {
  configuration: [
    "websiteUrl",
    "name",
    "tagline",
    "description",
    "categoryId",
    "categoryIds",
    "type",
    "platforms",
    "keywordsText",
  ],
  assets: ["logo", "bannerImage", "videoUrl", "galleryMedia"],
  commercial: ["pricingModel", "startingPriceCents", "currencyCode"],
  validation: [
    "verificationExpectedTxt",
    "verificationChecked",
    "verificationSuccess",
  ],
  positioning: [
    "githubUrl",
    "twitterUrl",
    "contactEmail",
    "utmCampaign",
    "alternativeIds",
  ],
}

export type EditProductWizardProps = {
  product: ProductForEditWizard
  categories: ProductWizardCategoryOption[]
  step: ProductDraftStep
  mode: "member"
  alternatives: ProductWizardAlternativeOption[]
}

function productEditStepPath(
  product: ProductForEditWizard,
  step: ProductDraftStep,
) {
  return `${memberProductPath(product.slug)}/edit/${step}`
}

function getStepForField(field: string): ProductDraftStep {
  for (const step of PRODUCT_DRAFT_STEPS) {
    if (PRODUCT_DRAFT_STEP_FIELDS[step].includes(field)) {
      return step
    }
  }

  return "configuration"
}

export default function EditProductWizard(props: EditProductWizardProps) {
  const router = useRouter()
  const [pendingAction, setPendingAction] = useState<
    null | "navigate" | "continue" | "save"
  >(null)
  const schema = editProductSchema
  const productAlreadyVerified = Boolean(
    props.product?.verification?.isVerified,
  )
  const initialValues = {
    ...getInitialValuesFromProduct(props.product),
    verificationExpectedTxt: props.product.verification?.verificationTxt ?? "",
    verificationChecked: productAlreadyVerified,
    verificationSuccess: productAlreadyVerified,
  }
  const form = useForm<EditProductValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: initialValues,
    mode: "onBlur",
  })
  const previousStep = getPreviousProductDraftStep(props.step)
  const nextStep = getNextProductDraftStep(props.step)

  const stepContent = (() => {
    switch (props.step) {
      case "configuration":
        return (
          <Step1
            categories={props.categories}
            platforms={PLATFORMS as any}
            lockWebsiteUrl
            enableAutofill
          />
        )
      case "assets":
        return (
          <Step2
            productId={props.product.id}
            productSlug={props.product.slug}
            galleryMedia={
              props.product.ProductMedia?.map((media: any) => ({
                id: media.id,
                imageUrl: media.imageUrl,
              })) ?? []
            }
            canEditGallery
            maxGallery={6}
          />
        )
      case "commercial":
        return <Step3 />
      case "validation":
        return <Step4 productId={props.product.id} persistOnVerify />
      case "positioning":
        return <Step5 alternatives={props.alternatives} />
    }
  })()

  function setValidationErrors(
    issues: Array<{ path: PropertyKey[]; message: string }>,
  ) {
    let firstInvalidStep: ProductDraftStep | null = null

    issues.forEach((issue) => {
      const field = issue.path.join(".")
      if (!field) return
      firstInvalidStep ??= getStepForField(String(issue.path[0] ?? field))
      form.setError(field as any, {
        type: "manual",
        message: issue.message,
      })
    })

    return firstInvalidStep
  }

  function validateCurrentStep(values: EditProductValues) {
    form.clearErrors()
    const parsed = productDraftStepSchemas[props.step].safeParse(values)
    if (parsed.success) return true

    setValidationErrors(parsed.error.issues)
    return false
  }

  async function saveProduct({
    validateStep,
    validateAll,
    showSuccess = false,
  }: {
    validateStep: boolean
    validateAll?: boolean
    showSuccess?: boolean
  }) {
    const values = form.getValues()
    if (validateStep && !validateCurrentStep(values)) {
      toast.error("Fix the highlighted fields to continue.")
      return false
    }

    let payload = values
    if (validateAll) {
      form.clearErrors()
      const fullValidation = schema.safeParse(values)
      if (!fullValidation.success) {
        const firstInvalidStep = setValidationErrors(
          fullValidation.error.issues,
        )
        if (firstInvalidStep && firstInvalidStep !== props.step) {
          const invalidStep = firstInvalidStep as ProductDraftStep
          toast.error(
            `Review ${PRODUCT_DRAFT_STEP_META[invalidStep].label} to continue.`,
          )
          router.push(productEditStepPath(props.product, invalidStep))
        } else {
          toast.error("Fix the highlighted fields to continue.")
        }
        return false
      }
      payload = fullValidation.data as EditProductValues
    }

    const result = await updateProductAction(
      props.product.id,
      toUpdatePayload(payload as EditProductValues),
    )
    if ((result as any)?.error) {
      toast.error((result as any).error)
      return false
    }

    form.reset(values)
    if (showSuccess) toast.success("Product updated successfully.")
    return true
  }

  async function handleContinue() {
    setPendingAction("continue")
    try {
      const saved = await saveProduct({ validateStep: true })
      if (!saved) return
      if (nextStep) {
        router.push(productEditStepPath(props.product, nextStep))
      }
    } finally {
      setPendingAction(null)
    }
  }

  async function handleNavigate(href: string) {
    setPendingAction("navigate")
    try {
      const saved = await saveProduct({ validateStep: true })
      if (!saved) return
      router.push(href)
    } finally {
      setPendingAction(null)
    }
  }

  async function handleSave() {
    setPendingAction("save")
    try {
      const saved = await saveProduct({
        validateStep: true,
        validateAll: true,
        showSuccess: true,
      })
      if (!saved) return
      router.push(memberProductPath(props.product.slug))
    } finally {
      setPendingAction(null)
    }
  }

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6">
      <ProductStepNav
        title={`Edit ${props.product.name}`}
        step={props.step}
        disabled={Boolean(pendingAction)}
        onSelect={(step) =>
          void handleNavigate(productEditStepPath(props.product, step))
        }
      />
      <FormProvider {...form}>
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault()
            if (nextStep) {
              void handleContinue()
            } else {
              void handleSave()
            }
          }}
        >
          <div className="product-edit-step-content">{stepContent}</div>
        </form>
      </FormProvider>

      <footer className="flex flex-col gap-3 border-t border-[#dbe5df] pt-6 md:flex-row md:items-center md:justify-between">
        <div>
          {previousStep ? (
            <Button
              type="button"
              variant="outline"
              className="border-[#dbe5df] text-sm font-semibold text-[#526964]"
              disabled={Boolean(pendingAction)}
              onClick={() => {
                void handleNavigate(
                  productEditStepPath(props.product, previousStep),
                )
              }}
            >
              <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
              Previous
            </Button>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 md:flex-row">
          {nextStep ? (
            <Button
              type="button"
              className="bg-[#245c4c] text-sm font-semibold text-white hover:bg-[#194737]"
              disabled={Boolean(pendingAction)}
              onClick={handleContinue}
            >
              {pendingAction === "continue"
                ? "Saving..."
                : `Continue to ${PRODUCT_DRAFT_STEP_META[nextStep].label}`}
              <ArrowRight className="ml-2 size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              className="bg-[#245c4c] text-sm font-semibold text-white hover:bg-[#194737]"
              disabled={Boolean(pendingAction)}
              onClick={handleSave}
            >
              {pendingAction === "save" ? "Saving..." : "Save Changes"}
              <Rocket className="ml-2 size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </footer>
    </section>
  )
}
