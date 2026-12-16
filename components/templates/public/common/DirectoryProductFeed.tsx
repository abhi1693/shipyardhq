"use client"

import { MoreProductsSkeleton } from "@/components/templates/public/browse/ProductRowsSkeleton"
import { Button } from "@/components/atoms/button"
import { useRef, useState } from "react"
import { getCategoryProductsPage } from "@/actions/public/categories/server-actions"
import { BrowseProductRow } from "@/components/templates/public/browse/BrowseProductRows"
import { getProductFeedPage } from "@/actions/public/products/feedPage"
import styles from "../categories/detail/detail.module.css"

type RowProduct = Parameters<typeof BrowseProductRow>[0]["product"] & {
  id: string
}

export function DirectoryProductFeed({
  kind,
  slug,
  initialProducts,
  initialPage,
  pageSize,
}: {
  kind: "category" | "tag"
  slug: string
  initialProducts: RowProduct[]
  initialPage: number | null
  pageSize: number
}) {
  const [extra, setExtra] = useState<RowProduct[]>([])
  const [nextPage, setNextPage] = useState(initialPage)
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle")
  const pending = useRef(false)

  async function loadMore() {
    if (pending.current || nextPage === null) return
    pending.current = true
    setStatus("loading")
    try {
      const result =
        kind === "category"
          ? await getCategoryProductsPage({ slug, page: nextPage, pageSize })
          : await getProductFeedPage({
              kind: "tag",
              slug,
              page: nextPage,
            }).then((response) => ({
              products: response.items,
              nextPage: response.hasMore ? nextPage + 1 : null,
            }))
      const seen = new Set([...initialProducts, ...extra].map(({ id }) => id))
      setExtra([...extra, ...result.products.filter(({ id }) => !seen.has(id))])
      setNextPage(result.nextPage)
      setStatus("idle")
    } catch {
      setStatus("error")
    } finally {
      pending.current = false
    }
  }

  return (
    <>
      <div className="browse-list">
        {[...initialProducts, ...extra].map((product) => (
          <BrowseProductRow
            key={product.id}
            product={product}
            showCategory={false}
          />
        ))}
        {status === "loading" && (
          <MoreProductsSkeleton count={pageSize} showCategory={false} />
        )}
      </div>
      {nextPage !== null && (
        <div className={styles.more}>
          {status === "error" && (
            <p role="alert">Couldn’t load more products. Please try again.</p>
          )}
          <Button
            variant="ghost"
            size={null}
            type="button"
            aria-busy={status === "loading"}
            disabled={status === "loading"}
            onClick={loadMore}
          >
            Load more
          </Button>
        </div>
      )}
    </>
  )
}
