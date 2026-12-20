export const adSkus = [
  "billboard",
  "promoted",
  "homepage",
  "category",
  "keyword",
  "search",
] as const
export const skus = [...adSkus, "article", "directories"] as const
export type Sku = (typeof skus)[number]
export type AdSku = (typeof adSkus)[number]
export function isSku(value: string): value is Sku {
  return skus.some((key) => value === key)
}
export function isAd(value: string): value is AdSku {
  return adSkus.some((key) => value === key)
}
export const titles: Record<Sku, string> = {
  billboard: "Premium billboard",
  promoted: "Promoted listing",
  homepage: "Homepage spotlight",
  category: "Category spotlight",
  keyword: "Keyword spotlight",
  search: "Search priority",
  article: "Founder article",
  directories: "Directory submissions",
}
export const descriptions: Record<Sku, string> = {
  billboard:
    "Own the only billboard in the homepage launch feed. Choose your artwork, headline and call to action.",
  promoted:
    "Put a sponsored product card in rotation across discovery feeds and relevant product pages.",
  homepage:
    "Keep your logo and tagline in the homepage sponsor row for the entire run.",
  category: "Reach people browsing a category your product belongs to.",
  search: "Lead relevant Shipyard searches with one labeled product result.",
  keyword:
    "Show up on a matching keyword page when people are looking for a specific tool.",
  article:
    "Answer a short interview. Get a researched draft, edit it and submit it for editorial review.",
  directories:
    "Choose eligible destinations and let our team submit your product. Track each submission and its receipt.",
}
export type Offer = {
  sku: Sku
  priceCents: number
  units: number
  days: number
  capacity: number
  version: number
  enabled: boolean
}
export type CartItem = { sku: Sku; quantity: number; version: number }
export const maxQuantity = (sku: Sku) =>
  sku === "billboard" ? 3 : sku === "directories" ? 10 : 99
export const usd = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)
export function unitLabel({
  sku,
  days,
  units,
}: Pick<Offer, "sku" | "days" | "units">) {
  if (sku === "directories")
    return units + (units === 1 ? " submission" : " submissions")
  if (sku === "article") return "1 article"
  return days + (days === 1 ? " day" : " days")
}
export function readCart(value: unknown): CartItem[] {
  if (!Array.isArray(value) || value.length > skus.length) return []
  const result: CartItem[] = []
  for (const row of value) {
    if (
      !row ||
      !isSku(row.sku) ||
      !Number.isSafeInteger(row.quantity) ||
      row.quantity < 1 ||
      row.quantity > maxQuantity(row.sku) ||
      !Number.isSafeInteger(row.version) ||
      row.version < 1 ||
      result.some((x) => x.sku === row.sku)
    )
      return []
    result.push({ sku: row.sku, quantity: row.quantity, version: row.version })
  }
  return result
}
export const DAY = 86400000
export const bookingDays = 84
export function firstBookingDay(now: Date) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 2),
  )
}
export function campaignState(
  ad: { status: string; startsAt: Date; endsAt: Date },
  now: Date,
) {
  if (ad.status === "pending")
    return ad.startsAt <= now ? "Review overdue" : "In review"
  if (ad.status === "cancelled") return "Cancelled"
  if (ad.status === "declined") return "Declined"
  return ad.startsAt > now
    ? "Scheduled"
    : ad.endsAt > now
      ? "Active"
      : "Completed"
}
