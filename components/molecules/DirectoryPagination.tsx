import { FilterLink } from "@/components/molecules/FilterNavigation"

export function DirectoryPagination({
  path,
  page,
  hasMore,
}: {
  path: string
  page: number
  hasMore: boolean
}) {
  if (page === 1 && !hasMore) return null
  const [base, query] = path.split("?")
  function href(target: number) {
    const params = new URLSearchParams(query)
    if (target === 1) params.delete("page")
    else params.set("page", String(target))
    params.sort()
    return params.size ? base + "?" + params : base
  }

  return (
    <nav
      aria-label="Directory pages"
      className="flex justify-between gap-4 text-sm font-bold text-[#0051d5]"
    >
      {page > 1 && (
        <FilterLink prefetch={false} rel="prev" href={href(page - 1)}>
          Previous page
        </FilterLink>
      )}
      {hasMore && (
        <FilterLink prefetch={false} rel="next" href={href(page + 1)}>
          Next page
        </FilterLink>
      )}
    </nav>
  )
}
