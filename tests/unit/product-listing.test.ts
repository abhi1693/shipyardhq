import { expect, it } from "vitest"
import {
  mergeDraftPayload,
  productDraftStepSchemas,
} from "@/lib/productWizard/draft"
import { listingErrors, panelForField } from "@/lib/productWizard/listing"
import { editProductSchema } from "@/lib/productWizard/schema"
const draft = mergeDraftPayload({
  websiteUrl: "https://example.com",
  name: "Calendar",
  tagline: "Schedule classes",
  description: "A shared calendar",
  categoryId: "design",
  logo: "https://example.com/logo.png",
})
it("allows a legacy single category draft without optional media or verification", () => {
  expect(listingErrors(draft)).toEqual({})
})
it("requires root websites for new submissions but keeps legacy products editable", () => {
  const legacy = { ...draft, websiteUrl: "https://app.example.com/legacy" }
  expect(listingErrors(legacy).websiteUrl).toMatch(/without a path/)
  expect(
    listingErrors({ ...draft, websiteUrl: "https://app.example.com/" }),
  ).toEqual({})
  expect(productDraftStepSchemas.configuration.safeParse(legacy).success).toBe(
    true,
  )
  expect(editProductSchema.parse(legacy).websiteUrl).toBe(legacy.websiteUrl)
})
it("routes missing pricing and invalid optional fields to their own panels", () => {
  const fields = listingErrors({
    ...draft,
    pricingModel: "subscription",
    galleryMedia: ["invalid"],
    githubUrl: "invalid",
    name: " ",
    categoryIds: [],
  })
  expect(Object.keys(fields).map(panelForField)).toEqual(
    expect.arrayContaining([
      "configuration",
      "commercial",
      "category",
      "assets",
      "positioning",
    ]),
  )
  expect(fields.startingPriceCents).toBeTruthy()
  expect(fields.currencyCode).toBeTruthy()
})
