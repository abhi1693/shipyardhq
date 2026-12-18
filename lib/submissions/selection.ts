import { hasFreeRoute, type Summary } from "@/lib/directories/catalog"
import type {
  Platform,
  ProductType,
  SubmissionSelection,
} from "@/lib/vendor/prisma/client"

export type ProductProfile = {
  type: ProductType
  platforms: Platform[]
  category: string
  keywords: string[]
}

export type Destination = Pick<
  Summary,
  | "slug"
  | "name"
  | "domain"
  | "logo"
  | "category"
  | "productTypes"
  | "pricing"
  | "method"
  | "instructionsOnly"
  | "reciprocal"
  | "rating"
  | "stale"
> & {
  priceNote: string
  eligibility: string
  version: string
  inUse: boolean
}

export type Preferences = {
  mode: SubmissionSelection
  minimumDr: number
  allowAccounts: boolean
  allowLinks: boolean
}

export const defaults: Preferences = {
  mode: "automatic",
  minimumDr: 0,
  allowAccounts: false,
  allowLinks: false,
}

const requiredPlatform: Record<string, Platform> = {
  "chrome-web-store": "chrome_extension",
  "firefox-addons": "firefox_extension",
  "f-droid": "android",
  flathub: "linux",
}

export function exclusion(
  product: ProductProfile,
  item: Destination,
  prefs: Pick<Preferences, "minimumDr">,
) {
  if (item.slug === "shipyard-hq") return "Already on Shipyard"
  if (item.inUse) return "Already in a campaign"
  if (!item.productTypes.includes(product.type)) return "Different product type"
  const platform = requiredPlatform[item.slug]
  if (platform && !product.platforms.includes(platform))
    return "Requires " + platform.replaceAll("_", " ")
  if (!hasFreeRoute(item))
    return item.pricing === "paid" ? "Paid route" : "Unconfirmed pricing"
  if (item.reciprocal === "unknown") return "Unconfirmed link terms"
  if (
    prefs.minimumDr &&
    (item.rating === null || item.stale || item.rating < prefs.minimumDr)
  )
    return item.stale || item.rating === null
      ? "No recent DR"
      : "Below minimum DR"
  return null
}

// These requirements affect review, not whether the member can tick a row.
export function requirements(items: Destination[]) {
  return {
    accounts: items.some((item) => item.method === "account"),
    links: items.some((item) => item.reciprocal === "required"),
  }
}

export function confirmedRequirements(
  required: ReturnType<typeof requirements>,
  prefs: Preferences,
) {
  return (
    (!required.accounts || prefs.allowAccounts) &&
    (!required.links || prefs.allowLinks)
  )
}

// Recommendation rules apply only when initialising Automatic. A maker can
// know their audience or platform better than the product metadata suggests.
function recommended(product: ProductProfile, item: Destination) {
  if (item.method === "account" || item.reciprocal === "required") return false
  if (
    item.instructionsOnly ||
    item.method === "repository" ||
    item.category === "marketplaces"
  )
    return false
  const topics = [product.category, ...product.keywords].join(" ")
  if (
    item.category === "ai_tools" &&
    !/\b(ai|artificial intelligence|llms?|machine learning)\b/i.test(topics)
  )
    return false
  if (
    item.category === "developer_tools" &&
    product.type !== "api" &&
    !/\b(developer|devtools|programming|coding|devops)\b/i.test(topics)
  )
    return false
  if (item.category === "open_source" && product.type !== "open_source")
    return false
  return true
}

export function rankDestinations(
  product: ProductProfile,
  items: Destination[],
  prefs: Preferences,
) {
  function score(item: Destination) {
    const specialist = ["ai_tools", "developer_tools", "open_source"].includes(
      item.category,
    )
    return (
      (specialist ? 4 : 0) +
      (item.reciprocal !== "required" ? 2 : 0) +
      (item.method !== "account" ? 1 : 0)
    )
  }
  return items
    .map((item) => {
      const reason = exclusion(product, item, prefs)
      return {
        item,
        reason,
        recommended: !reason && recommended(product, item),
      }
    })
    .sort(
      (a, b) =>
        Number(!!a.reason) - Number(!!b.reason) ||
        Number(b.recommended) - Number(a.recommended) ||
        score(b.item) - score(a.item) ||
        (b.item.rating ?? -1) - (a.item.rating ?? -1) ||
        (a.item.slug < b.item.slug ? -1 : a.item.slug > b.item.slug ? 1 : 0),
    )
}

export function recommendedDirectories(
  rows: ReturnType<typeof rankDestinations>,
) {
  return rows.filter((row) => row.recommended).map(({ item }) => item)
}
