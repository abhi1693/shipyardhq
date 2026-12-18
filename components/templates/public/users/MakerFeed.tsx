"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "@/components/atoms/button"

interface FeedPage<Item> {
  items: Item[]
  hasMore: boolean
  nextPage: number | null
}

// The page keys this component by maker or directory filters. Only store
// additional results so a refreshed first page is reflected immediately.
export function MakerFeed<Item extends { id: string }>({
  initialItems,
  initialPage,
  initialHasMore,
  fetchPage,
  children,
  placeholder,
}: {
  initialItems: Item[]
  initialPage: number
  initialHasMore: boolean
  fetchPage: (page: number) => Promise<FeedPage<Item>>
  children: (items: Item[]) => ReactNode
  placeholder: ReactNode
}) {
  const [extra, setExtra] = useState<Item[]>([])
  const [page, setPage] = useState(initialHasMore ? initialPage : null)
  const [state, setState] = useState<"idle" | "pending" | "error">("idle")
  const trigger = useRef<HTMLButtonElement>(null)
  const fetching = useRef(false)

  const loadMore = useCallback(async () => {
    if (page === null || fetching.current) return
    fetching.current = true
    setState("pending")
    try {
      const result = await fetchPage(page)
      setExtra((items) => [...items, ...result.items])
      setPage(result.hasMore ? (result.nextPage ?? page + 1) : null)
      setState("idle")
    } catch {
      setState("error")
    } finally {
      fetching.current = false
    }
  }, [fetchPage, page])

  useEffect(() => {
    const node = trigger.current
    if (
      !node ||
      state !== "idle" ||
      typeof IntersectionObserver === "undefined"
    )
      return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore()
      },
      { rootMargin: "0px 0px 320px 0px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [loadMore, state])

  const unique = new Map(initialItems.map((item) => [item.id, item]))
  for (const item of extra) {
    if (!unique.has(item.id)) unique.set(item.id, item)
  }

  return (
    <>
      {children([...unique.values()])}
      {state === "pending" && placeholder}
      {page !== null && (
        <div className="flex flex-wrap items-center justify-center gap-3 py-4 text-sm">
          {state === "error" && (
            <p role="alert">Couldn’t load more. Please try again.</p>
          )}
          <Button
            ref={trigger}
            type="button"
            variant="outline"
            className="rounded-md shadow-none"
            disabled={state === "pending"}
            aria-busy={state === "pending"}
            onClick={loadMore}
          >
            {state === "error" ? "Try again" : "Load more"}
          </Button>
        </div>
      )}
    </>
  )
}
