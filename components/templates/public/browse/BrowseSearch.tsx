"use client"

import { Input } from "@/components/atoms/input"
import { useEffect, useRef } from "react"
import { Search } from "lucide-react"
import { trackDiscovery } from "@/lib/analytics/discoveryEvents"

const formId = "browse-search-form"

export function BrowseSearch({
  query = "",
  visibleResults,
}: {
  query?: string
  visibleResults: number
}) {
  const field = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function cancelSearch() {
    clearTimeout(timer.current)
    timer.current = undefined
  }

  function scheduleSearch(input: HTMLInputElement) {
    cancelSearch()
    if (!input.value.trim()) {
      input.form?.requestSubmit()
      return
    }
    timer.current = setTimeout(() => {
      timer.current = undefined
      input.form?.requestSubmit()
    }, 300)
  }

  useEffect(() => {
    function restoreSearch() {
      cancelSearch()
      if (field.current)
        field.current.value =
          new URLSearchParams(window.location.search).get("q") ?? ""
    }
    window.addEventListener("popstate", restoreSearch)
    return () => {
      cancelSearch()
      window.removeEventListener("popstate", restoreSearch)
    }
  }, [])

  useEffect(() => {
    const input = field.current
    if (input && document.activeElement !== input && !timer.current)
      input.value = query
    if (query)
      trackDiscovery({
        name: "ai_search_results",
        params: { visible_results: visibleResults },
      })
  }, [query, visibleResults])

  return (
    <label className="browse-search">
      <Search size={18} aria-hidden />
      <Input
        ref={field}
        form={formId}
        name="q"
        type="search"
        aria-label="Search products"
        aria-controls="browse-results"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={1000}
        placeholder="Search by name, keyword, or tag…"
        defaultValue={query}
        onFocus={() => trackDiscovery({ name: "ai_search_open" })}
        onBlur={(event) => {
          if (timer.current) {
            cancelSearch()
            event.currentTarget.form?.requestSubmit()
          }
        }}
        onChange={(event) => {
          if (!(event.nativeEvent as InputEvent).isComposing)
            scheduleSearch(event.currentTarget)
        }}
        onCompositionStart={cancelSearch}
        onCompositionEnd={(event) => scheduleSearch(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault()
            cancelSearch()
            event.currentTarget.form?.requestSubmit()
          }
        }}
      />
    </label>
  )
}
