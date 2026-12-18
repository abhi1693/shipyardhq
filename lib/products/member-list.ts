export type ProductListQuery = Record<string, string | string[] | undefined>
export const LISTINGS_PER_PAGE = 12
export const LISTING_SEARCH_LIMIT = 100

export function listingFilters(query: ProductListQuery = {}) {
  const { q, page, sort, status, planId } = query ?? {}
  return {
    q:
      typeof q === "string"
        ? q.trim().replaceAll("\0", "").slice(0, LISTING_SEARCH_LIMIT)
        : "",
    page:
      typeof page === "string" && /^[1-9]\d{0,6}$/.test(page)
        ? Number(page)
        : 1,
    sort: sort === "az" || sort === "updated" ? sort : "new",
    status:
      status === "draft" ||
      status === "scheduled" ||
      status === "published" ||
      status === "archived"
        ? status
        : undefined,
    planId:
      typeof planId === "string" && planId.length <= 128
        ? planId.trim() || undefined
        : undefined,
  } as const
}
