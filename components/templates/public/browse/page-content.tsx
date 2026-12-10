import { PublicAdLayout } from "@/components/templates/public/common/PublicAdLayout"
import Link from "next/link"
import { ListFilter } from "lucide-react"

import { EmptyState } from "@/components/molecules/empty-state"
import { BROWSE_PATH, HOME_PATH } from "@/lib/routes"
import { BROWSE_INITIAL_PAGE_SIZE, getBrowseResult } from "@/lib/browse/cache"
import {
  updateBrowsePath,
  browsePathFromParams,
  type BrowseSearchParams,
} from "@/lib/browse/seo"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { BrowseHeroSearch } from "@/components/templates/public/browse/BrowseHeroSearch"
import { BrowseRisingStars } from "@/components/templates/public/browse/BrowseRisingStars"
import { BrowseDiscoveryFilters } from "@/components/templates/public/browse/BrowseDiscoveryFilters"
import { BrowseProductRowsClient } from "@/components/templates/public/browse/BrowseProductRowsClient"
import { buildProductListItem } from "@/lib/seo/product-list"
import { resolveSiteUrl } from "@/lib/siteConfig"

export async function BrowsePageContent({
  searchParams,
}: {
  searchParams: Promise<BrowseSearchParams>
}) {
  const canonical = browsePathFromParams(await searchParams)
  const {
    filters: normalizedFilters,
    products,
    hasMore,
    total,
    useCases,
    categories,
    filterSummary,
    hasActiveFilters,
    feedFilters,
    pageTitle,
  } = await getBrowseResult(canonical)
  const page = normalizedFilters.page

  const launchedCount = categories.reduce(
    (total, category) => total + (category._count?.products ?? 0),
    0,
  )
  const siteUrl = resolveSiteUrl()
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${siteUrl}${canonical}#itemlist`,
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
        position: (page - 1) * BROWSE_INITIAL_PAGE_SIZE + index + 1,
        siteUrl,
      }),
    ),
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] text-[#0b1c30]">
      <CoreStructuredData
        scriptKeyPrefix="browse"
        webPage={{ path: canonical, name: pageTitle }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "App Directory", path: BROWSE_PATH },
          ],
        }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemList).replace(/</g, "\\u003c"),
        }}
      />
      <BrowseHeroSearch
        key={normalizedFilters.query}
        title={hasActiveFilters || page > 1 ? pageTitle : undefined}
        query={normalizedFilters.query}
        categories={categories}
        useCases={useCases}
        launchedCount={launchedCount}
      />

      <PublicAdLayout pathname={BROWSE_PATH}>
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 gap-10 px-4 py-12 md:px-6 @[1024px]/public-ad:grid-cols-[minmax(0,1fr)_320px] xl:py-6">
          <div className="min-w-0 space-y-12">
            <BrowseRisingStars products={products} />

            <section>
              <div className="mb-8 flex flex-col gap-4 border-b border-[#e2e8f0] pb-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <ListFilter
                      className="h-5 w-5 text-[#061d31]"
                      aria-hidden
                    />
                    <h2 className="text-2xl font-bold tracking-tight text-[#061d31]">
                      Fresh Finds
                    </h2>
                  </div>
                  <p className="text-sm text-[#43474c]">
                    {filterSummary.join(" • ")}
                  </p>
                </div>
                {hasActiveFilters ? (
                  <Link
                    href={BROWSE_PATH}
                    className="text-sm font-bold text-[#0051d5] underline-offset-4 hover:underline"
                  >
                    Reset filters
                  </Link>
                ) : null}
              </div>

              {products.length === 0 ? (
                <div className="flex min-h-[640px] items-start justify-center rounded-lg border border-dashed border-[#c4c6cd] bg-white p-10 text-center">
                  <EmptyState
                    title="No results in sight"
                    description="Adjust filters or jump into another category to keep your search going."
                    actionLabel="Reset filters"
                    actionHref={BROWSE_PATH}
                  />
                </div>
              ) : (
                <div className="space-y-6">
                  <BrowseProductRowsClient
                    key={canonical}
                    initialProducts={products}
                    initialHasMore={hasMore}
                    initialPage={page + 1}
                    pageSize={BROWSE_INITIAL_PAGE_SIZE}
                    searchParams={feedFilters}
                  />
                </div>
              )}
              {(page > 1 || hasMore) && (
                <nav
                  aria-label="Directory pages"
                  className="flex justify-between gap-4 text-sm font-bold text-[#0051d5]"
                >
                  {page > 1 && (
                    <Link
                      prefetch={false}
                      href={updateBrowsePath(canonical, {
                        page: String(page - 1),
                      })}
                    >
                      Previous page
                    </Link>
                  )}
                  {hasMore && (
                    <Link
                      prefetch={false}
                      href={updateBrowsePath(canonical, {
                        page: String(page + 1),
                      })}
                    >
                      Next page
                    </Link>
                  )}
                </nav>
              )}
            </section>
          </div>

          <BrowseDiscoveryFilters
            path={canonical}
            categories={categories}
            useCases={useCases}
            current={{
              tag: normalizedFilters.tag,
              useCase: normalizedFilters.useCase,
              category: normalizedFilters.category,
              sort: normalizedFilters.sort,
              query: normalizedFilters.query,
              platform: normalizedFilters.platform,
              pricingModel: normalizedFilters.pricingModel,
              productType: normalizedFilters.productType,
              minPrice: normalizedFilters.minPrice,
              maxPrice: normalizedFilters.maxPrice,
              badge: normalizedFilters.badge,
            }}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </PublicAdLayout>
    </main>
  )
}
