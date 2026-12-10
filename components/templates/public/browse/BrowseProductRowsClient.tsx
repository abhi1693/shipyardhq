"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import {
  getProductFeedPage,
  type ProductFeedPageRequest,
} from "@/actions/public/products/feedPage"
import ProductFeedCardSkeleton from "@/components/molecules/ProductFeedCard.skeleton"
import type { ProductCardBase } from "@/components/molecules/ProductCard"
import { BrowseProductRows } from "@/components/templates/public/browse/BrowseProductRows"

type BrowseRowsSearchParams = Omit<
  Extract<ProductFeedPageRequest, { kind: "browse" }>,
  "kind" | "page" | "pageSize"
>

interface BrowseProductRowsClientProps {
  initialProducts: ProductCardBase[]
  initialHasMore: boolean
  initialPage: number
  pageSize: number
  searchParams: BrowseRowsSearchParams
}

function renderLoadingSkeleton(count: number) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <ProductFeedCardSkeleton key={`browse-row-skeleton-${index}`} />
      ))}
    </div>
  )
}

export function BrowseProductRowsClient({
  initialProducts,
  initialHasMore,
  initialPage,
  pageSize,
  searchParams,
}: BrowseProductRowsClientProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const [items, setItems] = useState<ProductCardBase[]>(initialProducts)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [page, setPage] = useState(initialPage)
  const [isLoading, setIsLoading] = useState(false)

  const loadPage = useCallback(
    async (page: number) => {
      const result = await getProductFeedPage({
        kind: "browse",
        page,
        pageSize,
        ...searchParams,
      })

      return {
        items: result.items,
        hasMore: result.hasMore,
      }
    },
    [searchParams, pageSize],
  )

  useEffect(() => {
    setItems(initialProducts)
    setHasMore(initialHasMore)
    setPage(initialPage)
  }, [initialHasMore, initialPage, initialProducts])

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading) return

    setIsLoading(true)
    try {
      const result = await loadPage(page)
      setItems((previous) => {
        const previousIds = new Set(previous.map((item) => item.id))
        const nextItems = result.items.filter(
          (item) => !previousIds.has(item.id),
        )
        return nextItems.length ? [...previous, ...nextItems] : previous
      })
      setHasMore(result.hasMore)
      setPage((current) => current + 1)
    } catch {
      setHasMore(false)
    } finally {
      setIsLoading(false)
    }
  }, [hasMore, isLoading, loadPage, page])

  useEffect(() => {
    if (!hasMore) return
    const node = sentinelRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore()
        }
      },
      { rootMargin: "0px 0px 200px 0px" },
    )

    observer.observe(node)

    return () => observer.disconnect()
  }, [hasMore, loadMore])

  return (
    <section className="space-y-6" data-testid="browse-product-rows-client">
      {items.length ? <BrowseProductRows products={items} /> : null}

      {isLoading ? renderLoadingSkeleton(3) : null}

      {hasMore ? (
        <div
          ref={sentinelRef}
          aria-hidden="true"
          className="h-1 w-full"
          data-testid="browse-infinite-scroll-trigger"
        />
      ) : items.length ? (
        <p className="py-4 text-center text-sm text-[#43474c]">
          You&apos;ve reached the end of the directory.
        </p>
      ) : null}
    </section>
  )
}
