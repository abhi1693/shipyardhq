import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import { browsePathFromParams, type BrowseSearchParams } from "@/lib/browse/seo"
import Link from "next/link"

import { getPublicPlans } from "@/actions/public/plans/actions"
import { getWeeklySponsorOffer } from "@/lib/pricing/offer"
import { BROWSE_PATH, HOME_PATH } from "@/lib/routes"
import { BROWSE_INITIAL_PAGE_SIZE, getBrowseResult } from "@/lib/browse/cache"
import { browseFilterGroups } from "@/lib/browse/filters"
import { BrowseSearch } from "./BrowseSearch"
import { BrowseToolbar } from "./BrowseToolbar"
import { BrowseSidebar } from "./BrowseSidebar"
import { getCurrentWeeklyLead } from "@/lib/server/homepage/weekly-sponsors"
import { BrowseProductRowsClient } from "@/components/templates/public/browse/BrowseProductRowsClient"
import { buildProductListItem } from "@/lib/seo/product-list"
import { resolveSiteUrl } from "@/lib/siteConfig"

export async function BrowsePageContent({
  searchParams,
}: {
  searchParams: Promise<BrowseSearchParams>
}) {
  const params = await searchParams
  const path = browsePathFromParams(params)

  const [payload, lead, plans] = await Promise.all([
    getBrowseResult(path),
    getCurrentWeeklyLead(),
    getPublicPlans(),
  ])
  const {
    filters: normalizedFilters,
    products,
    hasMore,
    total = 0,
    categories,
    filterSummary,
    hasActiveFilters,
    feedFilters: feedParams,
  } = payload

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
  const filterKey = path

  return (
    <div data-browse-directory className="browse-page">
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
      <div className="browse-shell">
        <div className="browse-intro">
          <h1>
            Browse products<span>.</span>
          </h1>
          <BrowseSearch
            query={normalizedFilters.query}
            visibleResults={products.length}
          />
        </div>
        <BrowseSidebar lead={lead} price={getWeeklySponsorOffer(plans).price}>
          <BrowseToolbar
            total={total}
            filters={normalizedFilters}
            groups={groups}
            verification={normalizedFilters.verified}
          />
        </BrowseSidebar>
        <div className="browse-results" id="browse-results" tabIndex={-1}>
          <div className="browse-list-heading">
            <div className="browse-summary">
              <strong role="status">
                {total.toLocaleString("en-US")}{" "}
                {total === 1 ? "product" : "products"}
              </strong>
              {filterSummary.length > 2 && (
                <span>{filterSummary.slice(2).join(" · ")}</span>
              )}
              {hasActiveFilters && products.length > 0 && (
                <Link href={BROWSE_PATH}>Reset filters</Link>
              )}
            </div>
            {products.length > 0 && (
              <>
                <span className="browse-category-heading" aria-hidden="true">
                  Category
                </span>
                <span className="browse-price-heading" aria-hidden="true">
                  Pricing
                </span>
              </>
            )}
          </div>
          {products.length ? (
            <BrowseProductRowsClient
              key={filterKey}
              initialProducts={products}
              initialHasMore={hasMore}
              initialPage={normalizedFilters.page + 1}
              pageSize={BROWSE_INITIAL_PAGE_SIZE}
              searchParams={feedParams}
            />
          ) : (
            <div className="browse-empty">
              <h2>No products found</h2>
              <p>Try a different search or clear your filters.</p>
              {hasActiveFilters && (
                <Link href={BROWSE_PATH}>Clear filters</Link>
              )}
            </div>
          )}
          <DirectoryPagination
            path={path}
            page={normalizedFilters.page}
            hasMore={hasMore}
          />
        </div>
      </div>
    </div>
  )
}
