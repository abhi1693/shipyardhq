import {
  addProductSchema,
  fieldErrors,
  type ProductWizardInputAdd,
} from "./schema"
import type { ProductDraftStep } from "./draft"

export const panels = {
  configuration: "Product details",
  category: "Categories and platforms",
  assets: "Media",
  commercial: "Pricing",
  positioning: "Links and alternatives",
  validation: "Domain verification",
} as const
export type ListingPanel = ProductDraftStep | "category"
export function panelForField(field: string): ListingPanel {
  const key = field.split(".")[0]
  if (["categoryIds", "categoryId", "type", "platforms"].includes(key))
    return "category"
  if (["logo", "galleryMedia", "bannerImage", "videoUrl"].includes(key))
    return "assets"
  if (["pricingModel", "startingPriceCents", "currencyCode"].includes(key))
    return "commercial"
  if (
    [
      "githubUrl",
      "twitterUrl",
      "contactEmail",
      "alternativeIds",
      "utmCampaign",
    ].includes(key)
  )
    return "positioning"
  return "configuration"
}
export function listingErrors(values: ProductWizardInputAdd) {
  const result = addProductSchema.safeParse(values)
  return result.success ? {} : fieldErrors(result.error.issues)
}

export const requiredListingFields = [
  ["websiteUrl", "Website"],
  ["name", "Product name"],
  ["tagline", "Tagline"],
  ["description", "Description"],
  ["categoryIds", "Category"],
  ["logo", "Product logo"],
  ["pricingModel", "Pricing"],
] as const

export function listingProgress(values: ProductWizardInputAdd) {
  const errors = listingErrors(values)
  const incomplete = requiredListingFields.filter(([key]) =>
    key === "pricingModel"
      ? Object.keys(errors).some((k) => panelForField(k) === "commercial")
      : errors[key],
  )
  return { incomplete, done: requiredListingFields.length - incomplete.length }
}

/** Don’t unmount a panel with text that has not yet become a form value. */
export function pendingListingInput(container: HTMLElement | null) {
  const input = container?.querySelector<HTMLInputElement>("[data-entry-error]")
  if (input) {
    input.focus()
    return input.dataset.entryError
  }
  if (container?.querySelector('[aria-busy="true"]'))
    return "Wait for the current operation to finish."
}
