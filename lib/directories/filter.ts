import {
  categoryLabels,
  hasFreeRoute,
  noLinkRequired,
  pricingLabels,
  linkLabels,
  methodLabels,
  type Summary,
} from "./catalog"
import {
  getProductTypeMeta,
  productTypeValueFromSlug,
} from "@/lib/product-types/models"

export const ratingOptions = [30, 40, 50, 60, 70, 80, 90]
export const sortLabels = {
  free: "Free first",
  dr: "Highest DR",
  new: "Newest",
  az: "A–Z",
}
export type DirectorySort = keyof typeof sortLabels
export const filterKeys = [
  "q",
  "audience",
  "type",
  "cost",
  "backlink",
  "link",
  "method",
  "sort",
  "minDr",
  "band",
] as const
export type FilterKey = (typeof filterKeys)[number]

function keyOf<T extends object>(values: T, key: string | null) {
  return key && Object.hasOwn(values, key) ? (key as keyof T) : undefined
}
export function readFilters(params: URLSearchParams) {
  const cost = params.get("cost")
  const audience = params.get("audience")
  const band = ratingBands.find((b) => String(b.min) === params.get("band"))
  const category =
    keyOf(categoryLabels, audience) ??
    (Object.keys(categoryLabels) as Summary["category"][]).find(
      (k) => categoryLabels[k] === audience,
    )
  return {
    query: params.get("q") ?? "",
    category,
    type: productTypeValueFromSlug(params.get("type")),
    cost:
      cost === "free"
        ? ("free" as const)
        : cost === "basic"
          ? ("basic" as const)
          : keyOf(pricingLabels, cost),
    noLink: params.get("backlink") === "no",
    link: keyOf(linkLabels, params.get("link")),
    method: keyOf(methodLabels, params.get("method")),
    minDr: band
      ? undefined
      : ratingOptions.find((n) => String(n) === params.get("minDr")),
    band,
    sort: keyOf(sortLabels, params.get("sort")),
  }
}
export const ratingBands = Array.from({ length: 10 }, (_, i) => ({
  min: i * 10,
  max: i === 9 ? 100 : i * 10 + 9,
}))
export const inBand = (
  rating: number | null,
  band: (typeof ratingBands)[number],
) => rating !== null && rating >= band.min && rating < band.max + 1

export function filterDirectories<T extends Summary>(
  items: T[],
  filters: Partial<ReturnType<typeof readFilters>> = {},
): T[] {
  const {
    query = "",
    category,
    type,
    cost,
    noLink,
    link,
    method,
    sort,
    minDr,
    band,
  } = filters
  const term = query.trim().toLowerCase().replace(/[-_]/g, " ")
  return items
    .filter(
      (item) =>
        (!category || item.category === category) &&
        (!type || item.productTypes.includes(type)) &&
        (!noLink || noLinkRequired(item)) &&
        (!cost ||
          (cost === "free"
            ? hasFreeRoute(item)
            : cost === "basic"
              ? item.pricing === "free"
              : item.pricing === cost)) &&
        (!link || item.linkType === link) &&
        (!method || item.method === method) &&
        (minDr === undefined ||
          (item.rating !== null && item.rating >= minDr)) &&
        (!band || inBand(item.rating, band)) &&
        (!term ||
          [
            item.name,
            item.domain,
            categoryLabels[item.category],
            item.summary,
            ...item.productTypes.map((t) => getProductTypeMeta(t)?.label),
          ]
            .join(" ")
            .toLowerCase()
            .replace(/[-_]/g, " ")
            .includes(term)),
    )
    .sort((a, b) => {
      const order =
        sort === "dr"
          ? (b.rating ?? -1) - (a.rating ?? -1)
          : sort === "new"
            ? b.publishedAt.getTime() - a.publishedAt.getTime()
            : sort === "az"
              ? 0
              : Number(hasFreeRoute(b)) - Number(hasFreeRoute(a))
      return order || a.name.localeCompare(b.name, "en")
    })
}
