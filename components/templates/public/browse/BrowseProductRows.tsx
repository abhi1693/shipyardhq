"use client"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { measurePlacement } from "@/lib/commerce/impressions"
import type { DirectoryPriority as Priority } from "@/lib/server/search/directory-placement"
import { productPath } from "@/lib/routes"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BadgeCheck } from "lucide-react"

import {
  ProductLogoImage,
  productInitials,
} from "@/components/atoms/product-logo-image"
import { ProductPrice } from "@/components/atoms/product-price"
import type {
  ProductCardBase,
  ProductCardItem,
} from "@/components/molecules/ProductCard"
import { toProductCardItem } from "@/lib/products/card-item"
import { categoryPath } from "@/lib/routes"
import { trackDiscovery } from "@/lib/analytics/discoveryEvents"

export function BrowseProductRow({
  product,
  searchPosition,
  showCategory = true,
  priority,
}: {
  priority?: Priority
  showCategory?: boolean
  product: Pick<
    ProductCardItem,
    | "name"
    | "slug"
    | "logo"
    | "tagline"
    | "isVerified"
    | "categories"
    | "pricingModel"
    | "startingPriceCents"
    | "currencyCode"
  >
  searchPosition?: number
}) {
  const link = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (priority && link.current)
      return measurePlacement(link.current, priority)
  }, [priority])
  const category = product.categories?.[0]
  function trackSearchClick() {
    if (searchPosition)
      trackDiscovery({
        name: "ai_search_result_click",
        params: {
          result_type: "product",
          result_position: searchPosition,
          placement: priority ? "sponsored" : "organic",
        },
      })
  }

  return (
    <article
      className="browse-row"
      data-sponsored={priority ? "search" : undefined}
    >
      <div className="browse-product">
        <span
          className="browse-logo"
          data-initials={productInitials(product.name)}
          aria-hidden="true"
        >
          <ProductLogoImage
            src={product.logo === "/opengraph.png" ? null : product.logo}
            name={product.name}
            fill
            sizes="44px"
            optimizationWidth={88}
            className="object-cover"
          />
        </span>
        <div className="min-w-0">
          {priority && <span className="browse-disclosure">Sponsored</span>}
          <div className="browse-product-title">
            <Link
              ref={link}
              rel={priority ? "sponsored" : undefined}
              href={productPath(product.slug)}
              onClick={searchPosition ? trackSearchClick : undefined}
              onAuxClick={
                searchPosition
                  ? (event) => {
                      if (event.button === 1) trackSearchClick()
                    }
                  : undefined
              }
            >
              {product.name}
            </Link>
            {product.isVerified && (
              <BadgeCheck size={15} role="img" aria-label="Verified" />
            )}
          </div>
          {product.tagline && <p>{product.tagline}</p>}
        </div>
      </div>
      {showCategory && category?.slug && (
        <Link className="browse-category" href={categoryPath(category.slug)}>
          {category.name}
        </Link>
      )}
      <ProductPrice className="browse-price" product={product} />
    </article>
  )
}

export function BrowseProductRows({
  products,
  searchActive = false,
  priority,
  offset = 0,
  promotion,
}: {
  products: ProductCardBase[]
  searchActive?: boolean
  priority?: Priority
  offset?: number
  promotion?: ReactNode
}) {
  const router = useRouter()
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Cross-path ad navigation can load a fresh document before the streamed
    // rows are available for the browser's native Back restoration.
    const saved = history.state?.directoryScroll
    if (saved?.href === location.href && Number.isFinite(saved.y)) {
      window.scrollTo(0, saved.y)
      const state = { ...history.state }
      delete state.directoryScroll
      history.replaceState(state, "")
    }
    function remember(event: MouseEvent) {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const anchor =
        event.target instanceof Element ? event.target.closest("a") : null
      if (
        !anchor ||
        !list.current?.contains(anchor) ||
        anchor.target === "_blank"
      )
        return
      history.replaceState(
        {
          ...history.state,
          directoryScroll: { href: location.href, y: window.scrollY },
        },
        "",
      )
    }
    window.addEventListener("click", remember, true)
    return () => window.removeEventListener("click", remember, true)
  }, [])
  const [expired, setExpired] = useState<string>()
  useEffect(() => {
    if (!priority) return
    const { endsAt, token } = priority
    let timer: ReturnType<typeof setTimeout>
    function expire() {
      clearTimeout(timer)
      const remaining = endsAt - Date.now()
      if (remaining > 0) {
        timer = setTimeout(expire, Math.min(2147483647, remaining))
        return
      }
      setExpired(token)
      router.refresh()
    }
    expire()
    window.addEventListener("pageshow", expire)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("pageshow", expire)
    }
  }, [priority, router])
  const ticket = priority && expired !== priority.token ? priority : undefined
  const first = ticket && products.find((p) => p.slug === ticket.slug)
  const organic = first
    ? products.filter((p) => p.slug !== first.slug)
    : products
  const rows = organic.map((product, index) => (
    <BrowseProductRow
      key={product.id}
      product={toProductCardItem(product)}
      searchPosition={
        searchActive ? offset + index + (first ? 2 : 1) : undefined
      }
    />
  ))
  return (
    <div
      ref={list}
      className="browse-list"
      data-product-feed-section="fresh-finds"
    >
      {first && (
        <BrowseProductRow
          key={first.id}
          product={toProductCardItem(first)}
          priority={ticket}
          searchPosition={offset + 1}
        />
      )}
      {rows.slice(0, 4)}
      {promotion}
      {rows.slice(4)}
    </div>
  )
}
