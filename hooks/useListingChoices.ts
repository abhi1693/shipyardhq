"use client"

import { useEffect, useState } from "react"

export type ListingChoice = {
  id: string
  name: string
  icon?: string | null
  websiteUrl?: string | null
}
export type ChoiceKind = "categoryIds" | "alternativeIds"
type Page = { items: ListingChoice[]; next: string | null }

function usePage(key: string, debounce: boolean) {
  const [result, setResult] = useState<{ key: string; page?: Page }>()
  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    const timer = setTimeout(
      async () => {
        try {
          const response = await fetch("/api/products/choices?" + key, {
            signal: controller.signal,
          })
          if (!response.ok) throw Error()
          const page: Page = await response.json()
          if (!controller.signal.aborted) setResult({ key, page })
        } catch {
          if (!controller.signal.aborted) setResult({ key })
        }
      },
      debounce ? 200 : 0,
    )
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [key, debounce])
  return result?.key === key ? result : undefined
}

export function useSelectedChoices(
  kind: ChoiceKind,
  ids: readonly string[] = [],
) {
  const params = new URLSearchParams({ kind })
  for (const id of ids) params.append("id", id)
  const result = usePage(ids.length ? params.toString() : "", false)
  return ids.map(
    (id) =>
      result?.page?.items.find((item) => item.id === id) ?? {
        id,
        name: result ? "Unavailable" : "Loading…",
      },
  )
}

export function useChoiceSearch(kind: ChoiceKind, q: string, cursor: string) {
  return usePage(
    new URLSearchParams({ kind, q: q.trim(), cursor }).toString(),
    !!q && !cursor,
  )
}
