"use client"

import { FilterProgress } from "@/components/molecules/FilterNavigation"
import { Button } from "@/components/atoms/button"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { Filter } from "lucide-react"

export function BrowseFilterPanel({
  label,
  buttonLabel,
  activeCount,
  resultsHref,
  resultsLabel,
  countLabel,
  pending,
  selectedCategory,
  children,
}: {
  label: string
  buttonLabel: string
  activeCount: number
  resultsHref: string
  resultsLabel: string
  countLabel?: string
  pending?: boolean
  selectedCategory?: string
  children: ReactNode
}) {
  const [expanded, setExpanded] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const options = useRef<HTMLDivElement>(null)
  const optionsId = useId()

  useEffect(() => {
    const row = options.current?.querySelector<HTMLInputElement>(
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
  }, [selectedCategory, expanded])

  function closeFilters() {
    setExpanded(false)
    toggle.current?.focus()
  }

  return (
    <section
      className="browse-refinements"
      aria-label={label}
      onKeyDown={(event) => {
        if (expanded && event.key === "Escape") closeFilters()
      }}
    >
      <Button
        variant="ghost"
        size={null}
        type="button"
        className="browse-control browse-mobile-toggle relative"
        ref={toggle}
        aria-expanded={expanded}
        aria-controls={optionsId}
        onClick={() => setExpanded(!expanded)}
      >
        <Filter size={16} aria-hidden /> {buttonLabel}
        {activeCount > 0 && (
          <span className="browse-filter-count">{activeCount}</span>
        )}
        {pending && <FilterProgress />}
      </Button>
      {countLabel && (
        <span className="browse-count" role="status">
          {countLabel}
        </span>
      )}
      <div
        id={optionsId}
        ref={options}
        className="browse-options relative"
        data-expanded={expanded}
        aria-busy={pending}
      >
        {pending && <FilterProgress top />}
        {children}
        <a
          href={resultsHref}
          className="browse-show-results"
          onClick={() => setExpanded(false)}
        >
          {resultsLabel}
        </a>
      </div>
    </section>
  )
}
