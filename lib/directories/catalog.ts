import type {
  SubmissionDirectory,
  SubmissionDirectoryRating,
  SubmissionCategory,
  SubmissionLink,
  SubmissionLinkEvidence,
  SubmissionMethod,
  SubmissionPricing,
  ReciprocalLink,
} from "@/lib/vendor/prisma/client"

export const categoryLabels = {
  launches: "Launch platforms",
  software: "Software directories",
  developer_tools: "Developer tools",
  ai_tools: "AI tools",
  open_source: "Open source",
  marketplaces: "App marketplaces",
} satisfies Record<SubmissionCategory, string>

export const pricingLabels = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
  unknown: "Unconfirmed",
} satisfies Record<SubmissionPricing, string>
export const linkLabels = {
  dofollow: "Dofollow",
  nofollow: "Nofollow",
  conditional: "Conditional",
  sponsored: "Sponsored",
  unknown: "Unverified",
} satisfies Record<SubmissionLink, string>
export const linkEvidenceLabels = {
  unknown: "Unverified",
  example: "Example listing",
  policy: "Published policy",
  free_plan: "Free plan terms",
} satisfies Record<SubmissionLinkEvidence, string>
export const reciprocalLabels = {
  required: "Required",
  optional: "Optional",
  none: "Not required",
  unknown: "Unverified",
} satisfies Record<ReciprocalLink, string>
export const methodLabels = {
  account: "Account",
  form: "Web form",
  repository: "Repository",
  email: "Email",
} satisfies Record<SubmissionMethod, string>

export type Measurement = Pick<
  SubmissionDirectoryRating,
  "rating" | "measuredOn" | "version"
>
export type Directory = SubmissionDirectory & {
  ratings: Measurement[]
  rating: number | null
  stale: boolean
}
export type Summary = Pick<
  Directory,
  | "slug"
  | "name"
  | "domain"
  | "category"
  | "productTypes"
  | "logo"
  | "summary"
  | "headline"
  | "pricing"
  | "linkType"
  | "linkEvidence"
  | "reciprocal"
  | "method"
  | "submissionUrl"
  | "instructionsOnly"
  | "rating"
  | "stale"
> & { publishedAt: Date; measuredOn: Date | null }

// Only send the fields needed for browsing to the interactive list.
export function summarizeDirectory(item: Directory): Summary {
  const {
    slug,
    name,
    domain,
    category,
    productTypes,
    logo,
    summary,
    headline,
    pricing,
    linkType,
    linkEvidence,
    reciprocal,
    method,
    submissionUrl,
    instructionsOnly,
    rating,
    stale,
  } = item
  return {
    slug,
    name,
    domain,
    category,
    productTypes,
    logo,
    summary,
    headline,
    pricing,
    linkType,
    linkEvidence,
    reciprocal,
    method,
    submissionUrl,
    instructionsOnly,
    rating,
    stale,
    publishedAt: item.publishedAt ?? item.createdAt,
    measuredOn: item.ratings[0]?.measuredOn ?? null,
  }
}

export function currentRating(latest: Measurement | undefined, now: number) {
  if (!latest || latest.measuredOn.getTime() > now)
    return { rating: null, stale: false }
  const days =
    Math.floor(now / 86_400_000) -
    Math.floor(latest.measuredOn.getTime() / 86_400_000)
  return {
    rating: days > 30 ? null : latest.rating,
    stale: days > 14 && days <= 30,
  }
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
export const isoDate = (date: Date) => date.toISOString().slice(0, 10)
export const hasFreeRoute = (item: Pick<Directory, "pricing">) =>
  item.pricing === "free" || item.pricing === "freemium"
export const noLinkRequired = (item: Pick<Directory, "reciprocal">) =>
  item.reciprocal === "none" || item.reciprocal === "optional"
export const submissionLabel = (
  item: Pick<Directory, "instructionsOnly" | "method">,
) =>
  item.instructionsOnly
    ? "View instructions"
    : item.method === "repository"
      ? "Open request"
      : item.method === "email"
        ? "View contact details"
        : "Submit"

export function collectionForCategory(category: Summary["category"]) {
  return category.replaceAll("_", "-")
}
