"use client"

import { MoreProductsSkeleton } from "@/components/templates/public/browse/ProductRowsSkeleton"
import { Button } from "@/components/atoms/button"
import { useRef, useState } from "react"
import {
  getProductFeedPage,
  type ProductFeedPageRequest,
} from "@/actions/public/products/feedPage"
import type { ProductCardBase } from "@/components/molecules/ProductCard"
import { BrowseProductRows } from "@/components/templates/public/browse/BrowseProductRows"

export type BrowseRowsSearchParams = Omit<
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

export function BrowseProductRowsClient({
  initialProducts,
  initialHasMore,
  initialPage,
  pageSize,
  searchParams,
}: BrowseProductRowsClientProps) {
  const [extra, setExtra] = useState<ProductCardBase[]>([])
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [page, setPage] = useState(initialPage)
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle")
  const pending = useRef(false)

  async function loadMore() {
    if (pending.current || !hasMore) return
    pending.current = true
    setStatus("loading")
    try {
      const result = await getProductFeedPage({
        kind: "browse",
        page,
        pageSize,
        ...searchParams,
      })
      const seen = new Set(
        [...initialProducts, ...extra].map((product) => product.id),
      )
      setExtra([...extra, ...result.items.filter((item) => !seen.has(item.id))])
      setHasMore(result.hasMore)
      setPage(page + 1)
      setStatus("idle")
    } catch {
      setStatus("error")
    } finally {
      pending.current = false
    }
  }

  return (
    <section aria-label="Products" data-testid="browse-product-rows-client">
      <BrowseProductRows
        products={[...initialProducts, ...extra]}
        searchActive={Boolean(searchParams.q)}
      >
        {status === "loading" && <MoreProductsSkeleton count={pageSize} />}
      </BrowseProductRows>
      {hasMore && (
        <div className="browse-pagination">
          {status === "error" && (
            <p role="alert">Couldn’t load more products. Please try again.</p>
          )}
          <Button
            variant="ghost"
            size={null}
            type="button"
            className="browse-control"
            aria-busy={status === "loading"}
            disabled={status === "loading"}
            onClick={loadMore}
          >
            Load more
          </Button>
        </div>
      )}
    </section>
  )
}
