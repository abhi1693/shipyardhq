"use client"

import { Disclosure } from "@/components/atoms/disclosure"
import Link from "next/link"
import { Minus, Plus } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import type { PublicUsersPageResult } from "@/actions/public/users/actions"
import { getPublicUsersPage } from "@/actions/public/users/server-actions"
import { MakerAvatar } from "../MakerAvatar"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { USERS_PATH, productPath, userPath } from "@/lib/routes"

type MakerListItem = PublicUsersPageResult["items"][number]

interface MakersFeedClientProps {
  category?: string
  query: string
  initialItems: MakerListItem[]
  initialPage: number
  pageSize: number
  initialHasMore: boolean
}

function MakersFeedClient({
  query,
  category,
  initialItems,
  initialPage,
  pageSize,
  initialHasMore,
}: MakersFeedClientProps) {
  const normalizedInitialPage =
    Number.isFinite(initialPage) && initialPage > 0 ? initialPage : 2
  const normalizedPageSize =
    Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 18

  const [items, setItems] = useState<MakerListItem[]>(initialItems)
  const [page, setPage] = useState<number>(normalizedInitialPage)
  const [hasMore, setHasMore] = useState<boolean>(initialHasMore)
  const [isLoading, setIsLoading] = useState(false)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const resetKey = useMemo(
    () =>
      [
        normalizedPageSize,
        normalizedInitialPage,
        initialItems.map((item) => item.id).join("|"),
      ].join(":"),
    [initialItems, normalizedInitialPage, normalizedPageSize],
  )

  useEffect(() => {
    setItems(initialItems)
    setPage(normalizedInitialPage)
    setHasMore(initialHasMore)
  }, [initialHasMore, initialItems, normalizedInitialPage, resetKey])

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading) return

    setIsLoading(true)
    try {
      const result = await getPublicUsersPage({
        page,
        pageSize: normalizedPageSize,
        query,
        category,
      })

      setItems((previous) => {
        const existingIds = new Set(previous.map((item) => item.id))
        const nextItems = result.items.filter(
          (item) => !existingIds.has(item.id),
        )

        if (!nextItems.length) return previous
        return [...previous, ...nextItems]
      })

      setHasMore(result.hasMore)
      setPage((current) => {
        if (result.nextPage) return result.nextPage
        if (result.hasMore) return current + 1
        return current
      })
    } catch {
      setHasMore(false)
    } finally {
      setIsLoading(false)
    }
  }, [hasMore, isLoading, normalizedPageSize, page, query, category])

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !hasMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting)
        if (isVisible) {
          loadMore()
        }
      },
      { rootMargin: "0px 0px 320px 0px" },
    )

    observer.observe(node)

    return () => {
      observer.disconnect()
    }
  }, [hasMore, loadMore, resetKey])

  if (!items.length && !hasMore) {
    return (
      <section className="maker-no-results">
        <p>
          {category
            ? "No makers match these filters."
            : query
              ? "No makers found. Try another name."
              : "No makers have published a launch yet."}
        </p>
        {(category || query) && <Link href={USERS_PATH}>View all makers</Link>}
      </section>
    )
  }

  return (
    <div>
      <ul className="makers-grid">
        {items.map((maker) => (
          <li key={maker.id}>
            <MakerCard maker={maker} filteredByCategory={Boolean(category)} />
          </li>
        ))}
      </ul>
      {hasMore ? (
        <div
          ref={sentinelRef}
          className="flex justify-center py-4 text-sm text-[#43474c]"
        >
          {isLoading ? "Loading more makers..." : "Keep scrolling for more"}
        </div>
      ) : null}
    </div>
  )
}

function MakerCard({
  maker,
  filteredByCategory,
}: {
  maker: MakerListItem
  filteredByCategory: boolean
}) {
  const name =
    [maker.firstName, maker.lastName].filter(Boolean).join(" ").trim() ||
    "Shipyard maker"
  const count = maker._count.products
  const [latest, ...otherLaunches] = maker.products
  return (
    <article className="maker-card">
      <Link href={userPath(maker.id)} className="maker-identity">
        <MakerAvatar name={name} avatarUrl={maker.avatarUrl} />
        <div>
          <h2>{name}</h2>
          <span>
            {count.toLocaleString("en-US")}{" "}
            {count === 1 ? "launch" : "launches"}
          </span>
        </div>
      </Link>
      {latest && (
        <div className="maker-work">
          <div className="maker-launch-caption">
            <h3 className="maker-work-heading">
              {filteredByCategory ? "Latest in category" : "Latest launch"}
            </h3>
            <span className="maker-category-name">{latest.category.name}</span>
          </div>
          <Link href={productPath(latest.slug)} className="maker-launch-link">
            <span className="maker-launch-logo" aria-hidden>
              <ProductLogoImage
                src={latest.logo}
                name={latest.name}
                width={38}
                height={38}
              />
            </span>
            <span className="maker-launch-copy">
              <strong>{latest.name}</strong>
              {latest.tagline && <span>{latest.tagline}</span>}
            </span>
          </Link>
        </div>
      )}
      {otherLaunches.length > 0 && (
        <Disclosure
          className="maker-other-launches"
          showIndicator={false}
          summary={
            <>
              More launches
              <Plus size={14} aria-hidden="true" />
              <Minus size={14} aria-hidden="true" />
            </>
          }
        >
          <ul aria-label={`More launches by ${name}`}>
            {otherLaunches.map((product) => (
              <li key={product.slug}>
                <Link href={productPath(product.slug)}>{product.name}</Link>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}
    </article>
  )
}

export default MakersFeedClient
