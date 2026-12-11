"use client"

import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type ReactElement,
  type ChangeEvent,
  type FormEvent,
} from "react"
import { useRouter } from "next/navigation"
import { Filter } from "lucide-react"

import type { BrowsePageFilters } from "@/lib/browse/cache"
import { BROWSE_PATH } from "@/lib/routes"

import type { BrowseFilterGroup } from "@/lib/browse/filters"

const sortOptions = [
  { value: "new", label: "Newest" },
  { value: "votes", label: "Popular" },
  { value: "az", label: "A–Z" },
]

function BrowseFacet({
  group: { name, label, options },
  selected,
  onChange,
}: {
  group: BrowseFilterGroup
  selected?: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}) {
  const isCategory = name === "category"
  const allLabel = isCategory ? "All categories" : "All"
  return (
    <fieldset className="browse-facet">
      <legend>{label}</legend>
      <div
        className={isCategory ? "browse-choice-list" : "browse-choice-chips"}
      >
        {[{ value: "", label: allLabel }, ...options].map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === (selected ?? "")}
              onChange={onChange}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function BrowseToolbar({
  filters,
  groups,
  total,
  pathname = BROWSE_PATH,
  verification,
  defaultSort = "new",
  categoryNavigation,
}: {
  filters: Partial<BrowsePageFilters>
  categoryNavigation?: ReactElement
  pathname?: string
  verification?: boolean
  defaultSort?: "new" | "trending"
  groups: BrowseFilterGroup[]
  total: number
}) {
  const router = useRouter()
  const [expanded, setExpanded] = useState(false)
  const [pending, startTransition] = useTransition()
  const [selection, select] = useOptimistic(
    filters,
    (current, change: { name: string; value: string }) => ({
      ...current,
      [change.name]: change.value,
    }),
  )
  const searchForm = useRef<HTMLFormElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const activeCount = categoryNavigation
    ? Number(Boolean(filters.category))
    : groups.filter(({ name }) => filters[name]).length +
      Number(filters.minPrice != null || filters.maxPrice != null) +
      Number(verification === true)

  useEffect(() => {
    const row = searchForm.current?.querySelector<HTMLInputElement>(
      'input[name="category"]:checked',
    )?.parentElement
    const list = row?.parentElement
    if (!row || !list?.clientHeight) return
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop
    else if (
      row.offsetTop + row.offsetHeight >
      list.scrollTop + list.clientHeight
    )
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight
  }, [filters.category, expanded])

  function closeFilters() {
    setExpanded(false)
    toggle.current?.focus()
  }

  function navigate(
    range?: FormData,
    change?: { name: string; value: string },
  ) {
    if (!searchForm.current) return
    const values = new FormData(searchForm.current)
    const params = new URLSearchParams()
    for (const [name, raw] of values) {
      const value = String(raw).trim()
      if (value && !(name === "sort" && value === defaultSort))
        params.set(name, value)
    }
    if (
      (values.has("pricingModel")
        ? params.get("pricingModel")
        : filters.pricingModel) !== "free"
    ) {
      for (const name of ["minPrice", "maxPrice"] as const) {
        const value = range ? range.get(name) : filters[name]
        if (value != null && value !== "") params.set(name, String(value))
      }
    }
    startTransition(() => {
      if (change) select(change)
      const href = params.size ? `${pathname}?${params}` : pathname
      if (range || change) router.push(href, { scroll: false })
      else router.replace(href, { scroll: false })
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate(
      event.currentTarget === searchForm.current
        ? undefined
        : new FormData(event.currentTarget),
    )
  }

  function changeSelection(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.currentTarget
    navigate(undefined, { name, value })
  }

  return (
    <section
      className="browse-refinements"
      aria-label={
        categoryNavigation ? "Leaderboard filters" : "Filters and sorting"
      }
      onKeyDown={(event) => {
        if (expanded && event.key === "Escape") closeFilters()
      }}
    >
      <button
        type="button"
        className="browse-control browse-mobile-toggle"
        ref={toggle}
        aria-expanded={expanded}
        aria-controls="browse-options"
        onClick={() => setExpanded(!expanded)}
      >
        <Filter size={16} aria-hidden />{" "}
        {categoryNavigation ? "Filter by category" : "Filters & sort"}
        {activeCount > 0 && (
          <span className="browse-filter-count">{activeCount}</span>
        )}
      </button>
      <div
        id="browse-options"
        className="browse-options"
        data-expanded={expanded}
        aria-busy={pending}
      >
        {categoryNavigation ?? (
          <form
            ref={searchForm}
            id="browse-search-form"
            action={pathname}
            onSubmit={submit}
            aria-label="Browse products"
          >
            {(["tag", "alternative", "backlinkVerified"] as const).map(
              (key) =>
                filters[key] && (
                  <input
                    key={key}
                    type="hidden"
                    name={key}
                    value={String(filters[key])}
                  />
                ),
            )}
            {filters.badge && pathname === BROWSE_PATH && (
              <input type="hidden" name="badge" value={filters.badge} />
            )}
            <fieldset className="browse-facet">
              <legend>Sort by</legend>
              <div className="browse-sort-choices">
                {(defaultSort === "trending"
                  ? [
                      { value: "trending", label: "Most viewed" },
                      ...sortOptions.filter(
                        (option) => option.value !== "votes",
                      ),
                    ]
                  : sortOptions
                ).map(({ value, label }) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="sort"
                      value={value}
                      checked={value === selection.sort}
                      onChange={changeSelection}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {verification !== undefined && (
              <fieldset className="browse-facet">
                <legend>Verification</legend>
                <label className="browse-verified">
                  <input
                    type="checkbox"
                    name="verified"
                    value="true"
                    defaultChecked={verification}
                    key={String(verification)}
                    onChange={changeSelection}
                  />{" "}
                  Verified only
                </label>
              </fieldset>
            )}
            {groups.map((group) => (
              <BrowseFacet
                key={group.name}
                group={group}
                selected={selection[group.name]}
                onChange={changeSelection}
              />
            ))}
          </form>
        )}
        {!categoryNavigation && selection.pricingModel !== "free" && (
          <form
            className="browse-price-range"
            aria-label="Price range"
            onSubmit={submit}
          >
            <fieldset className="browse-facet">
              <legend>Price range (USD)</legend>
              <div className="browse-price-fields">
                <label>
                  Min
                  <input
                    key={filters.minPrice ?? ""}
                    type="number"
                    name="minPrice"
                    min="0"
                    max="500"
                    defaultValue={filters.minPrice}
                    placeholder="0"
                  />
                </label>
                <label>
                  Max
                  <input
                    key={filters.maxPrice ?? ""}
                    type="number"
                    name="maxPrice"
                    min="0"
                    max="500"
                    defaultValue={filters.maxPrice}
                    placeholder="500+"
                  />
                </label>
                <button
                  type="submit"
                  className="browse-control"
                  aria-label="Apply price range"
                >
                  Apply
                </button>
              </div>
            </fieldset>
          </form>
        )}
        <a
          href="#browse-results"
          className="browse-show-results"
          onClick={() => setExpanded(false)}
        >
          Show {total.toLocaleString("en-US")}{" "}
          {total === 1 ? "product" : "products"}
        </a>
      </div>
    </section>
  )
}
