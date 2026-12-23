import { BROWSE_PATH } from "@/lib/routes"
import type { StrOrArr } from "@/lib/urlParams"

const browseParams = [
  "alternative",
  "backlinkVerified",
  "badge",
  "category",
  "maxPrice",
  "minPrice",
  "page",
  "platform",
  "pricingModel",
  "productType",
  "q",
  "sort",
  "tag",
  "verified",
] as const

export type BrowseSearchParams = Partial<
  Record<(typeof browseParams)[number], StrOrArr>
>

export function browsePathFromParams(input: BrowseSearchParams) {
  const params = new URLSearchParams()
  for (const key of browseParams) {
    const raw = input[key]
    const value = (Array.isArray(raw) ? raw[0] : raw)?.trim()
    if (!value) continue
    if (key === "page" && value === "1") continue
    if (
      key === "sort" &&
      ((value === "new" && !params.has("q")) || value === "relevance")
    )
      continue
    if (key === "category" && value === "__all__") continue
    if ((key === "verified" || key === "backlinkVerified") && value === "false")
      continue
    params.set(key, value)
  }
  return params.size ? `${BROWSE_PATH}?${params}` : BROWSE_PATH
}

export function updateBrowsePath(
  path: string,
  updates: Record<string, string | undefined | null | false>,
) {
  const params = new URLSearchParams(path.split("?")[1])
  for (const [key, value] of Object.entries(updates)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  return browsePathFromParams(Object.fromEntries(params))
}
