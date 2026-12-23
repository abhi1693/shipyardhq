"use client"

import { Radio } from "@/components/atoms/radio"
import { Checkbox } from "@/components/atoms/checkbox"
import { Input } from "@/components/atoms/input"
import { Button } from "@/components/atoms/button"
import {
  useOptimistic,
  useRef,
  useTransition,
  type ReactElement,
  type ChangeEvent,
  type FormEvent,
} from "react"
import { useRouter } from "next/navigation"
import { BrowseFilterPanel } from "./BrowseFilterPanel"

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
            <Radio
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
  countLabel,
  activeFilterCount,
  pathname = BROWSE_PATH,
  verification,
  defaultSort = "new",
  categoryNavigation,
}: {
  filters: Partial<Omit<BrowsePageFilters, "sort">> & {
    sort?: BrowsePageFilters["sort"] | "views"
  }
  categoryNavigation?: ReactElement
  pathname?: string
  verification?: boolean
  defaultSort?: "new" | "views"
  groups: BrowseFilterGroup[]
  total: number
  countLabel?: string
  activeFilterCount?: number
}) {
  const searching = pathname === BROWSE_PATH && Boolean(filters.query)
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [selection, select] = useOptimistic(
    filters,
    (current, change: { name: string; value: string }) => ({
      ...current,
      [change.name]: change.value,
    }),
  )
  const searchForm = useRef<HTMLFormElement>(null)
  const activeCount = categoryNavigation
    ? Number(Boolean(filters.category))
    : groups.filter(({ name }) => filters[name]).length +
      Number(filters.minPrice != null || filters.maxPrice != null) +
      Number(verification === true)

  function navigate(
    range?: FormData,
    change?: { name: string; value: string },
  ) {
    if (!searchForm.current) return
    const values = new FormData(searchForm.current)
    if (change) values.set(change.name, change.value)
    const params = new URLSearchParams()
    for (const [name, raw] of values) {
      const value = String(raw).trim()
      if (
        value &&
        !(name === "sort" && value === (searching ? "relevance" : defaultSort))
      )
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
      if (range && window.matchMedia("(min-width: 961px)").matches)
        document.getElementById("browse-results")?.scrollIntoView()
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
    <BrowseFilterPanel
      label={categoryNavigation ? "Leaderboard filters" : "Filters and sorting"}
      buttonLabel={categoryNavigation ? "Filter by category" : "Filters & sort"}
      activeCount={activeFilterCount ?? activeCount}
      resultsHref="#browse-results"
      countLabel={countLabel}
      resultsLabel={`Show ${countLabel ?? total.toLocaleString("en-US") + (total === 1 ? " product" : " products")}`}
      pending={pending}
      selectedCategory={filters.category}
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
              {(defaultSort === "views"
                ? [
                    { value: "views", label: "Most viewed" },
                    ...sortOptions.filter((option) => option.value !== "votes"),
                  ]
                : searching
                  ? [{ value: "relevance", label: "Relevance" }, ...sortOptions]
                  : sortOptions
              ).map(({ value, label }) => (
                <label key={value}>
                  <Radio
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
                <Checkbox
                  name="verified"
                  value="true"
                  defaultChecked={verification}
                  key={String(verification)}
                  onCheckedChange={(checked) =>
                    navigate(undefined, {
                      name: "verified",
                      value: checked === true ? "true" : "",
                    })
                  }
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
                <Input
                  key={filters.minPrice ?? ""}
                  type="number"
                  name="minPrice"
                  min="0"
                  max="500"
                  step="0.01"
                  defaultValue={filters.minPrice}
                  placeholder="0"
                />
              </label>
              <label>
                Max
                <Input
                  key={filters.maxPrice ?? ""}
                  type="number"
                  name="maxPrice"
                  min="0"
                  max="500"
                  step="0.01"
                  defaultValue={filters.maxPrice}
                  placeholder="500+"
                />
              </label>
              <Button
                variant="ghost"
                size={null}
                type="submit"
                className="browse-control"
                aria-label="Apply price range"
              >
                Apply
              </Button>
            </div>
          </fieldset>
        </form>
      )}
    </BrowseFilterPanel>
  )
}
