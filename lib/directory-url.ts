import { notFound } from "next/navigation"
import type { StrOrArr } from "@/lib/urlParams"

export type DirectoryPageSearch = Promise<{ page?: StrOrArr }>

export function directoryPageNumber(raw: StrOrArr) {
  const value = Array.isArray(raw) ? raw[0] : raw
  const page = Number(value)
  // Prisma accepts signed 32-bit offsets. Every public directory uses at most 100 rows per page.
  if (page > Math.floor(2_147_483_647 / 100)) notFound()
  return Number.isSafeInteger(page) && page > 0 ? page : 1
}

export function directoryPath(
  path: string,
  filters: {
    page?: number
    platform?: string
    pricingModel?: string
    productType?: string
    minPrice?: number
    maxPrice?: number
    badge?: string
    sort?: string
    query?: string
    verified?: boolean
    category?: string
  },
) {
  const params = new URLSearchParams()
  if (filters.category) params.set("category", filters.category)
  for (const key of [
    "platform",
    "pricingModel",
    "productType",
    "minPrice",
    "maxPrice",
    "badge",
  ] as const) {
    const value = filters[key]
    if (value != null) params.set(key, String(value))
  }
  if (filters.page && filters.page > 1) params.set("page", String(filters.page))
  if (filters.query) params.set("q", filters.query)
  if (filters.sort && filters.sort !== "new") params.set("sort", filters.sort)
  if (filters.verified && !path.startsWith("/verified/"))
    params.set("verified", "true")
  return params.size ? path + "?" + params : path
}
