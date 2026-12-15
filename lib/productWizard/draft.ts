import { listingProgress } from "./listing"
import { getInitialValuesForAdd } from "./mappers"
import type { ProductWizardInputAdd } from "./schema"

export const draftChangedMessage =
  "This draft changed in another tab. Copy your changes, then reload to see the latest version."

export const PRODUCT_DRAFT_STEPS = [
  "configuration",
  "assets",
  "commercial",
  "validation",
  "positioning",
] as const

export type ProductDraftStep = (typeof PRODUCT_DRAFT_STEPS)[number]
export type ProductDraftMode = "member"

export const PRODUCT_DRAFT_STEP_LABELS: Record<ProductDraftStep, string> = {
  configuration: "Details",
  assets: "Media",
  commercial: "Pricing",
  validation: "Verification",
  positioning: "Links",
}

export function isProductDraftStep(value: string): value is ProductDraftStep {
  return (PRODUCT_DRAFT_STEPS as readonly string[]).includes(value)
}

export function draftTitle(payload: unknown) {
  if (payload && typeof payload === "object") {
    if (
      "name" in payload &&
      typeof payload.name === "string" &&
      payload.name.trim()
    )
      return payload.name.trim()
    if ("websiteUrl" in payload && typeof payload.websiteUrl === "string") {
      const domain = URL.parse(payload.websiteUrl)?.hostname
      if (domain) return domain
    }
  }
  return "Untitled product"
}

export function mergeDraftPayload(payload: unknown): ProductWizardInputAdd {
  const base = getInitialValuesForAdd()
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return base
  }

  const merged = {
    ...base,
    ...(payload as Partial<ProductWizardInputAdd>),
  }

  if (
    (!Array.isArray(merged.categoryIds) || !merged.categoryIds.length) &&
    typeof merged.categoryId === "string" &&
    merged.categoryId.length
  ) {
    merged.categoryIds = [merged.categoryId]
  }

  return merged
}

export function productDraftStepPath(
  _mode: ProductDraftMode,
  draftId: string,
  step: ProductDraftStep,
) {
  return `/member/products/add/${draftId}/${step}`
}

export function summarizeDraft(payload: unknown, step: string) {
  const values = mergeDraftPayload(payload)
  const { done, incomplete } = listingProgress(values)
  return {
    title: draftTitle(payload),
    currentStep: isProductDraftStep(step) ? step : ("configuration" as const),
    websiteUrl: typeof values.websiteUrl === "string" ? values.websiteUrl : "",
    tagline: typeof values.tagline === "string" ? values.tagline : "",
    done,
    incomplete,
  }
}
