import type { ProductWizardInputAdd, ProductWizardInputEdit } from "./schema"
import type { ProductForEditWizard } from "@/types/product-wizard"

export function getInitialValuesForAdd(): ProductWizardInputAdd {
  return {
    name: "",
    tagline: "",
    description: "",
    websiteUrl: "",
    logo: "",
    categoryId: "",
    categoryIds: [],
    type: "saas",
    pricingModel: "free",
    startingPriceCents: undefined,
    currencyCode: undefined,
    platforms: [],
    keywordsText: "",
    bannerImage: "",
    galleryMedia: [],
    githubUrl: "",
    twitterUrl: "",
    videoUrl: "",
    contactEmail: "",
    utmCampaign: "",
    alternativeIds: [],
    verificationExpectedTxt: "",
    verificationChecked: false,
    verificationSuccess: false,
  }
}

export function getInitialValuesFromProduct(
  product: ProductForEditWizard,
): ProductWizardInputEdit {
  const categoryIds =
    Array.isArray(product.categories) && product.categories.length
      ? product.categories
          .map((entry) => entry.categoryId)
          .sort(
            (a, b) =>
              Number(b === product.categoryId) -
              Number(a === product.categoryId),
          )
      : product.categoryId
        ? [product.categoryId]
        : []

  return {
    name: product.name,
    tagline: product.tagline ?? "",
    description: product.description ?? "",
    websiteUrl: product.websiteUrl ?? "",
    logo: product.logo ?? "",
    categoryId: product.categoryId,
    categoryIds,
    type: product.type,
    pricingModel: product.pricingModel,
    startingPriceCents: product.startingPriceCents ?? undefined,
    currencyCode: product.currencyCode ?? undefined,
    platforms: product.platforms ?? [],
    keywordsText: (product.keywords ?? []).join(", "),
    bannerImage: product.bannerImage ?? "",
    galleryMedia: product.ProductMedia?.map((media) => media.imageUrl) ?? [],
    githubUrl: product.metadata?.githubUrl ?? "",
    twitterUrl: product.metadata?.twitterUrl ?? "",
    videoUrl: product.metadata?.videoUrl ?? "",
    contactEmail: product.metadata?.contactEmail ?? "",
    utmCampaign: product.metadata?.utmCampaign ?? "",
    alternativeIds: Array.isArray(product.alternatives)
      ? product.alternatives.map((alt) => alt.id)
      : [],
    status: product.status,
    verificationExpectedTxt: product.verification?.verificationTxt ?? "",
    verificationChecked: Boolean(product.verification?.isVerified),
    verificationSuccess: Boolean(product.verification?.isVerified),
  }
}
