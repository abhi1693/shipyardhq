import Link from "next/link"

import { EmptyState } from "@/components/molecules/empty-state"
import { BROWSE_PATH } from "@/lib/routes"
import {
  BROWSE_INITIAL_PAGE_SIZE,
  getBrowsePagePayload,
  type BrowseSort,
  type BrowsePageFilters,
} from "@/lib/browse/cache"
import { PLATFORM_SLUGS, getPlatformMeta } from "@/lib/platforms/config"
import { PRICING_MODEL_SLUGS, getPricingModelMeta } from "@/lib/pricing/models"
import {
  PRODUCT_TYPE_SLUGS,
  getProductTypeMeta,
} from "@/lib/product-types/models"
import { BADGE_OPTIONS } from "@/lib/constants"
import { BrowseToolbar, type BrowseFilterGroup } from "./BrowseToolbar"
import { BrowseSidebar } from "./BrowseSidebar"
import { getCurrentWeeklyLead } from "@/lib/server/homepage/weekly-sponsors"
import { BrowseProductRowsClient } from "@/components/templates/public/browse/BrowseProductRowsClient"
import { buildProductListItem } from "@/lib/seo/product-list"
import { resolveSiteUrl } from "@/lib/siteConfig"

type StrOrArr = string | string[] | undefined

interface BrowseSearchParams {
  useCase?: StrOrArr
  category?: StrOrArr
  sort?: StrOrArr
  q?: StrOrArr
  platform?: StrOrArr
  pricingModel?: StrOrArr
  productType?: StrOrArr
  minPrice?: StrOrArr
  maxPrice?: StrOrArr
  badge?: StrOrArr
}

const resolveSingle = (value: StrOrArr) =>
  Array.isArray(value) ? value[0] : value

const isBrowseSort = (value: string | undefined): value is BrowseSort =>
  value === "new" || value === "trending" || value === "votes" || value === "az"

const parsePriceBound = (value: string | undefined) => {
  if (!value) return undefined
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return undefined
  return Math.max(0, Math.min(500, Math.round(parsed)))
}

const parseSearchParams = (params: BrowseSearchParams): BrowsePageFilters => {
  const useCaseRaw = resolveSingle(params.useCase)
  const categoryRaw = resolveSingle(params.category)
  const sortRaw = resolveSingle(params.sort)
  const queryRaw = resolveSingle(params.q)?.trim()
  const platformRaw = resolveSingle(params.platform)
  const pricingModelRaw = resolveSingle(params.pricingModel)
  const productTypeRaw = resolveSingle(params.productType)
  const badgeRaw = resolveSingle(params.badge)

  return {
    useCase:
      useCaseRaw && useCaseRaw !== "__all__" ? useCaseRaw.trim() : undefined,
    category:
      categoryRaw && categoryRaw !== "__all__" ? categoryRaw.trim() : undefined,
    sort: isBrowseSort(sortRaw) ? sortRaw : "new",
    page: 1,
    query: queryRaw && queryRaw.length ? queryRaw : undefined,
    platform: getPlatformMeta(platformRaw)?.slug,
    pricingModel: getPricingModelMeta(pricingModelRaw)?.slug,
    productType: getProductTypeMeta(productTypeRaw)?.slug,
    minPrice: parsePriceBound(resolveSingle(params.minPrice)),
    maxPrice: parsePriceBound(resolveSingle(params.maxPrice)),
    badge: BADGE_OPTIONS.some((option) => option.value === badgeRaw)
      ? badgeRaw
      : undefined,
  }
}

export async function BrowsePageContent({
  searchParams,
}: {
  searchParams: Promise<BrowseSearchParams>
}) {
  const params = await searchParams
  const parsedFilters = parseSearchParams(params)

  const [payload, lead] = await Promise.all([
    getBrowsePagePayload(parsedFilters),
    getCurrentWeeklyLead(),
  ])
  const {
    filters: normalizedFilters,
    products,
    hasMore,
    total = 0,
    useCases,
    categories,
    filterSummary,
    hasActiveFilters,
  } = payload

  const siteUrl = resolveSiteUrl()
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${siteUrl}${BROWSE_PATH}#itemlist`,
    name: hasActiveFilters
      ? `Shipyard products matching ${filterSummary.join(", ")}`
      : "Shipyard product launches",
    description:
      "Browse public Shipyard product launches across apps, SaaS tools, APIs, AI products, developer tools, and startup projects.",
    numberOfItems: total,
    itemListOrder:
      normalizedFilters.sort === "az"
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListOrderDescending",
    itemListElement: products.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: index + 1,
        siteUrl,
      }),
    ),
  }

  const groups: BrowseFilterGroup[] = [
    {
      name: "category",
      label: "Category",
      options: categories.map(({ slug, name }) => ({
        value: slug,
        label: name,
      })),
    },
    {
      name: "useCase",
      label: "Use case",
      options: useCases.map(({ slug, label }) => ({ value: slug, label })),
    },
    {
      name: "platform",
      label: "Platform",
      options: PLATFORM_SLUGS.map((value) => ({
        value,
        label: getPlatformMeta(value)!.label,
      })),
    },
    {
      name: "productType",
      label: "Product type",
      options: PRODUCT_TYPE_SLUGS.map((value) => ({
        value,
        label: getProductTypeMeta(value)!.label,
      })),
    },
    {
      name: "pricingModel",
      label: "Pricing",
      options: PRICING_MODEL_SLUGS.map((value) => ({
        value,
        label: getPricingModelMeta(value)!.label,
      })),
    },
    {
      name: "badge",
      label: "Badge",
      options: BADGE_OPTIONS.map(({ value, label }) => ({ value, label })),
    },
  ]
  const feedParams = {
    q: normalizedFilters.query,
    sort: normalizedFilters.sort,
    useCase: normalizedFilters.useCase,
    category: normalizedFilters.category,
    platform: normalizedFilters.platform,
    pricingModel: normalizedFilters.pricingModel,
    productType: normalizedFilters.productType,
    badge: normalizedFilters.badge,
    minPrice: normalizedFilters.minPrice,
    maxPrice: normalizedFilters.maxPrice,
  }
  const filterKey = JSON.stringify(feedParams)

  return (
    <div data-browse-directory className="browse-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemList).replace(/</g, "\\u003c"),
        }}
      />
      <div className="browse-shell">
        <div className="browse-intro">
          <h1>
            Browse products<span>.</span>
          </h1>
          <BrowseToolbar
            key={filterKey}
            filters={normalizedFilters}
            groups={groups}
          />
          {hasActiveFilters && (
            <div className="browse-summary">
              <span>
                {[
                  `${total.toLocaleString("en-US")} ${total === 1 ? "product" : "products"}`,
                  ...filterSummary.slice(2),
                ].join(" · ")}
              </span>
              <Link href={BROWSE_PATH}>Reset filters</Link>
            </div>
          )}
        </div>
        <div className="browse-results">
          {products.length ? (
            <BrowseProductRowsClient
              key={filterKey}
              initialProducts={products}
              initialHasMore={hasMore}
              initialPage={2}
              pageSize={BROWSE_INITIAL_PAGE_SIZE}
              searchParams={feedParams}
            />
          ) : (
            <EmptyState
              title="No products found"
              description="Try a different search or clear your filters."
              actionLabel="Reset filters"
              actionHref={BROWSE_PATH}
            />
          )}
        </div>
        <BrowseSidebar lead={lead} />
      </div>
    </div>
  )
}
