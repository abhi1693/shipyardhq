"use client"

import Link from "next/link"
import { useSyncExternalStore, type ReactNode } from "react"
import { Search, X } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { Label } from "@/components/atoms/label"
import { Input } from "@/components/atoms/input"
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/atoms/table"
import { directoryCollectionPath } from "@/lib/routes"
import {
  categoryLabels,
  collectionForCategory,
  linkLabels,
  pricingLabels,
  type Summary,
} from "@/lib/directories/catalog"
import {
  filterDirectories,
  filterKeys,
  readFilters,
  type DirectorySort,
  type FilterKey,
} from "@/lib/directories/filter"
import { Attribution, Destination, GuideLink, Rating } from "./DirectoryParts"
import { DirectoryFilters } from "./DirectoryFilters"

function subscribe(refresh: () => void) {
  window.addEventListener("popstate", refresh)
  window.addEventListener("directory-filter", refresh)
  return () => {
    window.removeEventListener("popstate", refresh)
    window.removeEventListener("directory-filter", refresh)
  }
}
function change(key?: FilterKey, value?: string) {
  const url = new URL(location.href)
  if (!key) filterKeys.forEach((k) => url.searchParams.delete(k))
  else {
    if (key === "minDr") url.searchParams.delete("band")
    if (key === "band") url.searchParams.delete("minDr")
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  window.history.replaceState(null, "", url)
  window.dispatchEvent(new Event("directory-filter"))
}

export function DirectoryBrowser({
  items,
  defaultSort,
  intro,
  rail,
  children,
}: {
  items: Summary[]
  defaultSort: DirectorySort
  intro: ReactNode
  rail: ReactNode
  children: ReactNode
}) {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => "",
  )
  const params = new URLSearchParams(search)
  const filters = readFilters(params)
  const matches = filterDirectories(items, {
    ...filters,
    sort: filters.sort ?? defaultSort,
  })
  const active = filterKeys.filter((k) => params.has(k))
  const chartItems = filterDirectories(items, {
    ...filters,
    band: undefined,
    minDr: undefined,
  })
  const sort = filters.sort ?? defaultSort
  const ranked = sort === "dr"
  return (
    <div className="browse-shell">
      <header className="browse-intro">
        {intro}
        <Label className="browse-search">
          <Search size={18} aria-hidden />
          <Input
            className="p-0 shadow-none focus-visible:ring-0"
            aria-label="Search directories"
            type="search"
            placeholder="Search by name or type…"
            value={filters.query}
            onChange={(e) => change("q", e.target.value)}
          />
        </Label>
        <span className="sr-only" role="status">
          {active.length > 0 &&
            `${matches.length} matching ${matches.length === 1 ? "directory" : "directories"}`}
        </span>
      </header>
      <aside className="browse-sidebar" aria-label="Directory options">
        <DirectoryFilters
          filters={filters}
          defaultSort={defaultSort}
          change={change}
          count={matches.length}
          active={active.filter((k) => k !== "q").length}
          items={chartItems}
        />
        {rail}
      </aside>
      <section
        id="browse-results"
        className="browse-results"
        tabIndex={-1}
        aria-label="Submission directories"
      >
        {active.length > 0 && (
          <div className="browse-summary sd-heading">
            {filters.band && (
              <Button
                variant="link"
                size={null}
                type="button"
                className="sd-text-link"
                onClick={() => change("band", "")}
              >
                DR {filters.band.min}–{filters.band.max}{" "}
                <X size={13} aria-label="Remove range" />
              </Button>
            )}
            <Button
              variant="link"
              size={null}
              className="sd-text-link"
              onClick={() => change()}
            >
              Clear filters
            </Button>
          </div>
        )}
        {matches.length ? (
          <>
            <div className="browse-list sd-table">
              <Table aria-label="Compare submission directories">
                <TableHeader>
                  <TableRow>
                    <TableHead>Directory</TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Link type</TableHead>
                    <TableHead aria-label="Domain Rating">DR</TableHead>
                    <TableHead>Submission</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matches.map((item, index) => (
                    <TableRow className="sd-row" key={item.slug}>
                      <TableCell>
                        <div className="sd-identity">
                          {ranked && item.rating !== null && (
                            <small className="sd-rank">#{index + 1}</small>
                          )}
                          <GuideLink item={item} showAdded={sort === "new"} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="sd-price">
                          <strong>{pricingLabels[item.pricing]}</strong>
                          {item.reciprocal === "required" ? (
                            <small className="sd-required">
                              Link back required
                            </small>
                          ) : (
                            <Link
                              href={directoryCollectionPath(
                                collectionForCategory(item.category),
                              )}
                            >
                              {categoryLabels[item.category]}
                            </Link>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className="sd-link-type"
                          data-link={item.linkType}
                        >
                          {linkLabels[item.linkType]}
                          {item.linkEvidence === "example" &&
                            item.linkType !== "unknown" && (
                              <small>Example</small>
                            )}
                          {item.linkEvidence === "free_plan" && (
                            <small>Free plan</small>
                          )}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Rating item={item} />
                      </TableCell>
                      <TableCell>
                        <Destination item={item} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="sd-attribution">
              <Attribution />
            </p>
          </>
        ) : !items.length ? (
          <div className="browse-empty">
            <h2>No directories available yet</h2>
            <p>New submission guides will appear here as they are published.</p>
          </div>
        ) : (
          <div className="browse-empty">
            <h2>No matching directories</h2>
            <p>Try a different search or remove a filter.</p>
            <Button
              variant="link"
              size={null}
              className="sd-text-link"
              onClick={() => change()}
            >
              Show all {items.length} directories
            </Button>
          </div>
        )}
        {children}
      </section>
    </div>
  )
}
