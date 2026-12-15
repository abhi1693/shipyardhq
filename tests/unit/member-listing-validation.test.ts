import { expect, it, vi } from "vitest"
import { mergeDraftPayload } from "@/lib/productWizard/draft"
import {
  addProductSchema,
  partialProductSchema,
  schemaForProductEdit,
} from "@/lib/productWizard/schema"
import { readProductForm } from "@/lib/productWizard/submission"
import { listingErrors } from "@/lib/productWizard/listing"
import {
  coercePricing,
  productWebsiteInputError,
} from "@/lib/productWizard/transform"
import { removeUnusedProductImages } from "@/lib/server/productImages"

const remove = vi.hoisted(() => vi.fn())
vi.mock("server-only", () => ({}))
vi.mock("@/lib/blob", () => ({
  deleteBlob: remove,
  isManagedBlobUrl: (url: string) =>
    url.startsWith("https://media.example.org/"),
}))
const listing = mergeDraftPayload({
  name: "Launch",
  tagline: "A tagline",
  description: "Build a website",
  websiteUrl: "https://calendar.demo.test",
  logo: "https://calendar.demo.test/logo.svg",
  categoryIds: ["cat"],
  categoryId: "cat",
  platforms: ["web"],
})
it.each([
  ["name", "  "],
  ["tagline", "a".repeat(91)],
  ["description", "# Title"],
  ["description", "x".repeat(4801)],
  ["websiteUrl", "https://user:pass@website.example.org"],
  ["websiteUrl", "site..org"],
  ["websiteUrl", "app.example.org/docs"],
  ["categoryIds", ["cat", "cat"]],
  ["categoryIds", ["a", "b", "c", "d"]],
  ["platforms", ["web", "web"]],
  ["keywordsText", "x".repeat(33)],
  ["keywordsText", "a,b,c,d,e,f,g,h,i,j,k"],
  [
    "galleryMedia",
    Array.from({ length: 7 }, (_, i) => "https://example.org/" + i),
  ],
  ["videoUrl", "file:///video"],
  ["githubUrl", "https://github.com.fakesite.org/dev"],
  ["twitterUrl", "https://x.com.fakesite.org/dev"],
  ["contactEmail", "invalid@"],
  ["alternativeIds", ["alt", "alt"]],
  ["startingPriceCents", 0],
  ["currencyCode", "ZZZ"],
] as const)("rejects invalid %s entries", (field, value) => {
  expect(listingErrors({ ...listing, [field]: value })).toHaveProperty(field)
})
it("allows partial drafts but enforces all required fields before conversion", () => {
  const partial = mergeDraftPayload({ websiteUrl: "sub.example.org" })
  expect(partialProductSchema.parse(partial).websiteUrl).toBe(
    "https://sub.example.org",
  )
  expect(addProductSchema.safeParse(partial).success).toBe(false)
  expect(productWebsiteInputError("https://a-b.example.org")).toBeNull()
  expect(
    listingErrors({ ...listing, type: "browser_extension" }),
  ).toHaveProperty("platforms")
  expect(
    listingErrors({
      ...listing,
      type: "browser_extension",
      platforms: ["chrome_extension"],
    }),
  ).toEqual({})
})
it("keeps an existing path and legacy content editable without relaxing limits for replacement values", () => {
  const existing = {
    ...listing,
    name: "a".repeat(62),
    description: "# Old heading",
    websiteUrl: "https://example.org/legacy",
  }
  const schema = schemaForProductEdit(existing)
  expect(schema.safeParse({ ...existing, tagline: "Changed" }).success).toBe(
    true,
  )
  expect(schema.safeParse({ ...existing, name: "b".repeat(62) }).success).toBe(
    false,
  )
  expect(
    schema.safeParse({ ...existing, description: "# New heading" }).success,
  ).toBe(false)
})
it("requires a positive price and currency for paid products, clearing charges on free products", () => {
  const paid = {
    ...listing,
    pricingModel: "subscription" as const,
    startingPriceCents: 5100,
    currencyCode: "JPY",
  }
  expect(addProductSchema.safeParse(paid).success).toBe(true)
  expect(listingErrors({ ...paid, startingPriceCents: 5001 })).toHaveProperty(
    "startingPriceCents",
  )
  expect(listingErrors({ ...paid, currencyCode: null })).toHaveProperty(
    "currencyCode",
  )
  expect(coercePricing({ ...paid, pricingModel: "free" })).toMatchObject({
    startingPriceCents: null,
    currencyCode: null,
  })
})
it("rejects malformed arrays, repeated fields, files and invalid prices in direct submissions", () => {
  const form = new FormData()
  for (const [field, value] of Object.entries(listing)) {
    if (value !== undefined && typeof value !== "boolean")
      form.set(
        field,
        Array.isArray(value) ? JSON.stringify(value) : String(value),
      )
  }
  expect(readProductForm(form).values?.name).toBe("Launch")
  form.set("keywords", "invalid json")
  expect(readProductForm(form)).toHaveProperty("error")
  form.set("keywords", '["one","two"]')
  form.set("startingPriceCents", "12.45")
  expect(readProductForm(form)).toHaveProperty("error")
  form.delete("startingPriceCents")
  form.append("name", "other")
  expect(readProductForm(form)).toHaveProperty("error")
  form.set("name", new File([], "name.txt"))
  expect(readProductForm(form)).toHaveProperty("error")
})
it("only clears removed images belonging to this listing and keeps images used in another slot", async () => {
  const prefix = "https://media.example.org/me/products/one/"
  const cover = prefix + "cover.webp",
    gone = prefix + "shot.webp"
  await removeUnusedProductImages(
    "me",
    "one",
    {
      bannerImage: cover,
      galleryMedia: [
        gone,
        cover,
        "https://external.org/picture",
        "https://media.example.org/me/products/one-more/asset.png",
        "https://media.example.org/other/products/one/asset.png",
      ],
    },
    { logo: cover + "?v=2" },
  )
  expect(remove).toHaveBeenCalledTimes(1)
  expect(remove).toHaveBeenCalledWith(gone)
})
