import { MAX_SCREENSHOTS } from "./images"
import { z } from "zod"
import {
  MAX_LISTING_CHOICES,
  MAX_DESCRIPTION_LENGTH,
  MAX_KEYWORDS,
  MAX_KEYWORD_LENGTH,
  NAME_MAX_CHARS,
  TAGLINE_MAX_CHARS,
  PRODUCT_TYPES,
  PRICING_MODELS,
  PLATFORMS,
  platformsForType,
} from "./constants"
import {
  parseKeywords,
  productWebsiteInputError,
  cleanWebsiteUrlInput,
} from "./transform"
import { MAX_PRICE_CENTS, wholeCurrency } from "./price"

const httpUrl = z
  .string()
  .trim()
  .max(2048, "Use a shorter URL.")
  .refine((value) => {
    const url = URL.parse(value)
    return (
      url &&
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password &&
      !!url.hostname &&
      !/\s/.test(value)
    )
  }, "Enter a valid HTTP or HTTPS URL.")
const optionalUrl = httpUrl.or(z.literal("")).optional()
const websiteInput = (optional = false) =>
  z
    .string()
    .trim()
    .superRefine((raw, ctx) => {
      if (optional && !raw) return
      const message = productWebsiteInputError(raw)
      if (message) ctx.addIssue({ code: "custom", message })
    })
    .transform(cleanWebsiteUrlInput)

const unique = (items: string[]) => new Set(items).size === items.length
const identifier = z.string().trim().min(1).max(128)
const categoryIds = z
  .array(identifier)
  .max(MAX_LISTING_CHOICES, `Choose up to ${MAX_LISTING_CHOICES} categories.`)
  .refine(unique, "Choose different categories.")
const configuration = {
  websiteUrl: httpUrl,
  name: z
    .string()
    .trim()
    .min(1, "Enter the product name.")
    .max(NAME_MAX_CHARS, "Use up to 60 characters."),
  tagline: z
    .string()
    .trim()
    .min(1, "Enter a tagline.")
    .max(TAGLINE_MAX_CHARS, "Use up to 90 characters."),
  description: z
    .string()
    .trim()
    .min(1, "Enter a description.")
    .max(MAX_DESCRIPTION_LENGTH, "Use up to 4,800 characters.")
    .refine(
      (value) => !/(^|\n)\s*#(?!#)/.test(value),
      "Use Heading 2 or smaller (## or ###).",
    ),
  categoryId: z.string().trim().max(128).default(""),
  categoryIds: categoryIds.min(1, "Choose at least one category."),
  type: z.enum(PRODUCT_TYPES, { message: "Choose a product type." }),
  platforms: z
    .array(z.enum(PLATFORMS))
    .max(PLATFORMS.length)
    .refine(unique, "Choose different platforms.")
    .default([]),
  keywordsText: z
    .string()
    .trim()
    .max(1024, "Use up to 10 keywords.")
    .default("")
    .refine(
      (value) => parseKeywords(value).length <= MAX_KEYWORDS,
      "Use up to 10 keywords.",
    )
    .refine(
      (value) =>
        parseKeywords(value).every((word) => word.length <= MAX_KEYWORD_LENGTH),
      "Use up to 32 characters per keyword.",
    ),
}
const assets = {
  logo: httpUrl,
  bannerImage: optionalUrl,
  videoUrl: optionalUrl,
  galleryMedia: z
    .array(httpUrl)
    .max(MAX_SCREENSHOTS, "Add up to 6 screenshots.")
    .refine(unique, "Remove duplicate screenshots.")
    .default([]),
}
const supportedCurrencies = new Set(Intl.supportedValuesOf("currency"))
const pricing = {
  pricingModel: z.enum(PRICING_MODELS, { message: "Choose a pricing model." }),
  startingPriceCents: z
    .number({ message: "Enter a valid price with up to two decimal places." })
    .int("Enter a valid price.")
    .positive("Enter a price greater than zero.")
    .max(MAX_PRICE_CENTS, "Enter a price below 21,474,836.48.")
    .nullish(),
  currencyCode: z
    .string()
    .trim()
    .toUpperCase()
    .refine((code) => supportedCurrencies.has(code), "Choose a valid currency.")
    .nullish(),
}
const links = {
  githubUrl: optionalUrl.refine(
    (url) =>
      !url || /^(www\.)?github\.com$/i.test(URL.parse(url)?.hostname ?? ""),
    "Enter a GitHub link.",
  ),
  twitterUrl: optionalUrl.refine(
    (url) =>
      !url ||
      /^(www\.|mobile\.)?(twitter|x)\.com$/i.test(
        URL.parse(url)?.hostname ?? "",
      ),
    "Enter an X or Twitter link.",
  ),
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email("Enter a valid email address.").or(z.literal("")))
    .optional(),
  utmCampaign: z
    .string()
    .trim()
    .max(128, "Use up to 128 characters for the campaign.")
    .optional(),
  alternativeIds: z
    .array(identifier)
    .max(
      MAX_LISTING_CHOICES,
      `Choose up to ${MAX_LISTING_CHOICES} alternatives.`,
    )
    .refine(unique, "Choose different alternatives.")
    .default([]),
}
const verification = {
  verificationExpectedTxt: z.string().max(512).optional(),
  verificationChecked: z.boolean().optional(),
  verificationSuccess: z.boolean().optional(),
}

function checkPlatforms(
  input: { type: string; platforms: string[] },
  ctx: z.RefinementCtx,
) {
  const allowed = platformsForType(input.type)
  if (allowed && input.platforms.some((value) => !allowed.includes(value))) {
    ctx.addIssue({
      path: ["platforms"],
      code: "custom",
      message: "Choose platforms supported by this product type.",
    })
  }
}

function checkPricing(
  input: {
    pricingModel: string
    startingPriceCents?: number | null
    currencyCode?: string | null
  },
  ctx: z.RefinementCtx,
  final = true,
) {
  const paid =
    input.pricingModel === "subscription" || input.pricingModel === "one_time"
  if (final && paid && input.startingPriceCents == null)
    ctx.addIssue({
      path: ["startingPriceCents"],
      code: "custom",
      message: "Enter the starting price.",
    })
  if (
    final &&
    (paid || input.startingPriceCents != null) &&
    !input.currencyCode
  )
    ctx.addIssue({
      path: ["currencyCode"],
      code: "custom",
      message: "Choose a currency.",
    })
  if (
    input.startingPriceCents != null &&
    wholeCurrency(input.currencyCode) &&
    input.startingPriceCents % 100 !== 0
  )
    ctx.addIssue({
      path: ["startingPriceCents"],
      code: "custom",
      message: "Enter a whole amount for this currency.",
    })
}

const fields = {
  ...configuration,
  ...assets,
  ...pricing,
  ...links,
  ...verification,
}

// Drafts can be incomplete, but supplied values still have to be safe to restore.
export const partialProductSchema = z
  .object({
    ...fields,
    name: configuration.name.or(z.literal("")),
    tagline: configuration.tagline.or(z.literal("")),
    description: configuration.description.or(z.literal("")),
    categoryIds,
    websiteUrl: websiteInput(true),
    launchDate: z.iso.date().optional(),
    logo: httpUrl.or(z.literal("")),
  })
  .superRefine(checkPlatforms)
  .superRefine((value, ctx) => checkPricing(value, ctx, false))

export const addProductSchema = z
  .object({
    ...fields,
    websiteUrl: websiteInput(),
    launchDate: z.iso.date().optional(),
    status: z.enum(["draft", "published"]).optional(),
  })
  .superRefine(checkPlatforms)
  .superRefine(checkPricing)

export const editProductSchema = z
  .object({
    ...fields,
    status: z.enum(["draft", "published", "archived"]).optional(),
  })
  .superRefine(checkPlatforms)
  .superRefine(checkPricing)

export type ProductWizardInputAdd = z.infer<typeof addProductSchema>
export type ProductWizardInputEdit = z.infer<typeof editProductSchema>

// Older listings can keep existing content when a different section changes.
// On the server, the reference values always come from the owner's stored listing.
export function schemaForProductEdit(existing: ProductWizardInputEdit) {
  function keep<T extends z.ZodType<string | undefined>>(
    rule: T,
    stored: string | undefined,
  ) {
    return stored === undefined || rule.safeParse(stored).success
      ? rule
      : rule.or(z.literal(stored))
  }
  return editProductSchema.safeExtend({
    name: keep(configuration.name, existing.name),
    tagline: keep(configuration.tagline, existing.tagline),
    description: keep(configuration.description, existing.description),
    logo: keep(assets.logo, existing.logo),
    bannerImage: keep(assets.bannerImage, existing.bannerImage),
    githubUrl: keep(links.githubUrl, existing.githubUrl),
    twitterUrl: keep(links.twitterUrl, existing.twitterUrl),
    videoUrl: keep(assets.videoUrl, existing.videoUrl),
    contactEmail: keep(links.contactEmail, existing.contactEmail),
  })
}

export function fieldErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
) {
  const errors: Record<string, string> = {}
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "")
    if (key) errors[key] ??= issue.message
  }
  if (errors.logo) errors.logo = "Add a valid product logo."
  return errors
}
