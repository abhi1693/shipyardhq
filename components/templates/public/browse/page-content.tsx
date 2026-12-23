import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import {
  browsePathFromParams,
  updateBrowsePath,
  type BrowseSearchParams,
} from "@/lib/browse/seo"
import { parseDiscoveryQuery } from "@/lib/site-search"
import { pluralize } from "@/lib/pluralize"
import Link from "next/link"

import { BROWSE_PATH, HOME_PATH } from "@/lib/routes"
import { BROWSE_INITIAL_PAGE_SIZE, getBrowseResult } from "@/lib/browse/cache"
import { browseFilterGroups } from "@/lib/browse/filters"
import { BrowseResultsSkeleton, BrowseSearchSkeleton } from "./skeleton"
import { BrowseSearch } from "./BrowseSearch"
import { BrowseToolbar } from "./BrowseToolbar"
import { BrowseSidebar } from "./BrowseSidebar"
import { BrowseProductRows } from "./BrowseProductRows"
import { X } from "lucide-react"
import { Suspense } from "react"
import { BrowsePromotion } from "./BrowsePromotion"
import { buildProductListItem } from "@/lib/seo/product-list"
import { resolveSiteUrl } from "@/lib/siteConfig"

type Props = { searchParams: Promise<BrowseSearchParams> }

function countLabel(total: number, query?: string) {
  return (
    total.toLocaleString("en-US") +
    " " +
    pluralize(total, query ? "result" : "product")
  )
}

// All three slots share the same request-memoized lookup, including metadata.
async function BrowseCount({ searchParams }: Props) {
  const { total, filters } = await getBrowseResult(
    browsePathFromParams(await searchParams),
  )
  return (
    <span className="browse-count" role="status">
      {countLabel(total, filters.query)}
    </span>
  )
}

async function SearchField({ searchParams }: Props) {
  const { products, filters } = await getBrowseResult(
    browsePathFromParams(await searchParams),
  )
  return <BrowseSearch query={filters.query} visibleResults={products.length} />
}

export function BrowsePageContent(props: Props) {
  return (
    <div data-browse-directory className="browse-page">
      <div className="browse-shell">
        <div className="browse-intro">
          <div className="browse-title">
            <h1>
              Browse products<span>.</span>
            </h1>
            <Suspense fallback={null}>
              <BrowseCount {...props} />
            </Suspense>
          </div>
          <Suspense fallback={<BrowseSearchSkeleton />}>
            <SearchField {...props} />
          </Suspense>
          <a href="#browse-results" className="browse-skip">
            Skip to results
          </a>
        </div>
        <Suspense fallback={<BrowseResultsSkeleton />}>
          <BrowseResults {...props} />
        </Suspense>
      </div>
    </div>
  )
}

async function BrowseResults({ searchParams }: Props) {
  const path = browsePathFromParams(await searchParams)
  const payload = await getBrowseResult(path)
  const {
    filters: normalizedFilters,
    products,
    hasMore,
    total = 0,
    categories,
    filterSummary,
    chips,
    priority,
    hasActiveFilters,
  } = payload

  const search = parseDiscoveryQuery(normalizedFilters.query ?? "")
  const needsTag = search.tagsOnly && !search.text
  const siteUrl = resolveSiteUrl()
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${siteUrl}${path}#itemlist`,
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
        position:
          (normalizedFilters.page - 1) * BROWSE_INITIAL_PAGE_SIZE + index + 1,
        siteUrl,
      }),
    ),
  }

  const groups = browseFilterGroups(categories)

  return (
    <>
      <CoreStructuredData
        scriptKeyPrefix="browse"
        webPage={{ path, name: payload.pageTitle }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "App Directory", path: BROWSE_PATH },
          ],
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemList).replace(/</g, "\\u003c"),
        }}
      />
      <BrowseSidebar>
        <BrowseToolbar
          total={total}
          countLabel={countLabel(total, normalizedFilters.query)}
          activeFilterCount={chips.length}
          filters={normalizedFilters}
          groups={groups}
          verification={normalizedFilters.verified}
        />
      </BrowseSidebar>
      <div className="browse-results">
        <div className="browse-summary" id="browse-results" tabIndex={-1}>
          {chips.map(({ key, label }) => (
            <Link
              key={key}
              className="browse-chip"
              aria-label={"Remove " + label}
              href={updateBrowsePath(path, {
                [key]: null,
                ...(key === "minPrice" ? { maxPrice: null } : {}),
                page: null,
              })}
            >
              <span>{label}</span>
              <X aria-hidden size={14} />
            </Link>
          ))}
          {chips.length > 0 && (
            <Link
              href={browsePathFromParams({
                q: normalizedFilters.query,
                sort: normalizedFilters.sort,
              })}
            >
              Reset filters
            </Link>
          )}
        </div>
        {products.length ? (
          <BrowseProductRows
            key={path}
            products={products}
            priority={priority}
            searchActive={Boolean(normalizedFilters.query)}
            offset={(normalizedFilters.page - 1) * BROWSE_INITIAL_PAGE_SIZE}
            promotion={
              <Suspense fallback={null}>
                <BrowsePromotion exclude={priority?.slug} />
              </Suspense>
            }
          />
        ) : (
          <div className="browse-empty">
            <h2>{needsTag ? "Enter a tag" : "No products found"}</h2>
            <p>
              {needsTag
                ? "Type a tag after the prefix, for example #analytics."
                : chips.length
                  ? "Try a different search or reset your filters."
                  : "Try a different name, keyword, or tag."}
            </p>
          </div>
        )}
        <DirectoryPagination
          path={path}
          page={normalizedFilters.page}
          hasMore={hasMore}
        />
      </div>
    </>
  )
}
