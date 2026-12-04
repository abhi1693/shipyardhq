"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Filter, Search } from "lucide-react"

import type { BrowsePageFilters } from "@/lib/browse/cache"
import { BROWSE_PATH } from "@/lib/routes"

export type BrowseFilterGroup = {
  name:
    | "category"
    | "useCase"
    | "platform"
    | "pricingModel"
    | "productType"
    | "badge"
  label: string
  options: { value: string; label: string }[]
}

export function BrowseToolbar({
  filters,
  groups,
}: {
  filters: BrowsePageFilters
  groups: BrowseFilterGroup[]
}) {
  const router = useRouter()
  const [expanded, setExpanded] = useState(false)
  const [pricing, setPricing] = useState(filters.pricingModel ?? "")

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    for (const [name, raw] of new FormData(event.currentTarget)) {
      const value = String(raw).trim()
      if (value && !(name === "sort" && value === "new"))
        params.set(name, value)
    }
    setExpanded(false)
    router.push(params.size ? `${BROWSE_PATH}?${params}` : BROWSE_PATH, {
      scroll: false,
    })
  }

  return (
    <form
      action={BROWSE_PATH}
      onSubmit={submit}
      className="browse-toolbar"
      aria-label="Browse products"
    >
      <div className="browse-search">
        <button type="submit" aria-label="Search products">
          <Search size={18} aria-hidden />
        </button>
        <input
          name="q"
          type="search"
          aria-label="Search products"
          placeholder="Search products, tools, and apps…"
          defaultValue={filters.query}
        />
      </div>
      <button
        type="button"
        className="browse-control"
        aria-expanded={expanded}
        aria-controls="browse-filter-options"
        onClick={() => setExpanded(!expanded)}
      >
        <Filter size={16} aria-hidden /> Filters
      </button>
      <select
        className="browse-control"
        name="sort"
        aria-label="Sort products"
        defaultValue={filters.sort}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        <option value="new">Newest</option>
        <option value="trending">Trending</option>
        <option value="votes">Popular</option>
        <option value="az">A–Z</option>
      </select>
      <div
        id="browse-filter-options"
        hidden={!expanded}
        className="browse-filter-panel"
      >
        {groups.map(({ name, label, options }) => (
          <label key={name}>
            {label}
            <select
              name={name}
              defaultValue={filters[name] ?? ""}
              onChange={
                name === "pricingModel"
                  ? (event) => setPricing(event.target.value)
                  : undefined
              }
            >
              <option value="">All</option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Minimum price ($)
          <input
            type="number"
            inputMode="numeric"
            name="minPrice"
            min={0}
            max={500}
            placeholder="0"
            defaultValue={filters.minPrice}
            disabled={pricing === "free"}
          />
        </label>
        <label>
          Maximum price ($)
          <input
            type="number"
            inputMode="numeric"
            name="maxPrice"
            min={0}
            max={500}
            placeholder="500+"
            defaultValue={filters.maxPrice}
            disabled={pricing === "free"}
          />
        </label>
        <button className="browse-apply" type="submit">
          Apply filters
        </button>
      </div>
    </form>
  )
}
