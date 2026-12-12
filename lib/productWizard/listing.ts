import { addProductSchema, type ProductWizardInputAdd } from "./schema"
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
  const fields: Record<string, string> = {}
  const result = addProductSchema.safeParse(values)
  if (!result.success)
    for (const issue of result.error.issues)
      fields[issue.path.join(".")] ??= issue.message
  for (const key of ["name", "tagline", "description"] as const)
    if (!values[key]?.trim()) fields[key] = "Required"
  if (fields.logo && !values.logo) fields.logo = "Add a product logo."
  return fields
}
