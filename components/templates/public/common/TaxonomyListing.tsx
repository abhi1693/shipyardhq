import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import { directoryPath } from "@/lib/directory-url"
import type { ProductCardBase } from "@/components/molecules/ProductCard"
import {
  BrowseProductRowsClient,
  type BrowseRowsSearchParams,
} from "../browse/BrowseProductRowsClient"
import { BrowseSearch } from "../browse/BrowseSearch"
import { BrowseToolbar } from "../browse/BrowseToolbar"
import { browseFilterGroups } from "@/lib/browse/filters"
import { getBrowseCategories, normalizeBrowseFilters } from "@/lib/browse/cache"
import {
  PSEO_PRODUCT_SLICE_PAGE_SIZE,
  type ParsedPseoSearchParams,
} from "@/lib/pseo/product-slices"
import {
  TaxonomyDetailPage,
  type TaxonomyDetailPageProps,
} from "./TaxonomyDetailPage"

export type DirectoryScope = Pick<
  BrowseRowsSearchParams,
  | "platform"
  | "category"
  | "pricingModel"
  | "productType"
  | "verified"
  | "alternative"
  | "badge"
>

export async function TaxonomyListing({
  products,
  hasMore,
  parsed,
  scope,
  ...page
}: Omit<
  TaxonomyDetailPageProps,
  "feed" | "filters" | "resetHref" | "search"
> & {
  products: ProductCardBase[]
  hasMore: boolean
  parsed: ParsedPseoSearchParams
  scope: DirectoryScope
}) {
  const filters = normalizeBrowseFilters({ ...parsed, ...scope })
  const groups = browseFilterGroups(
    scope.category ? [] : await getBrowseCategories(),
  ).filter(({ name }) => !scope[name])
  const feedParams: BrowseRowsSearchParams = {
    category: filters.category,
    platform: filters.platform,
    productType: filters.productType,
    pricingModel: filters.pricingModel,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    sort: filters.sort,
    q: filters.query,
    verified: scope.verified || parsed.verified,
    badge: scope.badge,
    alternative: scope.alternative,
  }
  const canReset =
    groups.some(({ name }) => filters[name]) ||
    (!scope.verified && parsed.verified) ||
    filters.sort !== "new" ||
    filters.page > 1 ||
    filters.query ||
    filters.minPrice != null ||
    filters.maxPrice != null
  return (
    <TaxonomyDetailPage
      {...page}
      search={
        <BrowseSearch query={filters.query} visibleResults={products.length} />
      }
      resetHref={canReset ? page.carbonPathname : undefined}
      filters={
        <BrowseToolbar
          pathname={page.carbonPathname}
          filters={filters}
          groups={groups}
          total={page.total}
          verification={scope.verified ? undefined : parsed.verified}
        />
      }
      feed={
        products.length ? (
          <>
            <BrowseProductRowsClient
              key={JSON.stringify([
                page.carbonPathname,
                filters.page,
                feedParams,
              ])}
              initialProducts={products}
              initialHasMore={hasMore}
              initialPage={filters.page + 1}
              pageSize={PSEO_PRODUCT_SLICE_PAGE_SIZE}
              searchParams={feedParams}
            />
            <DirectoryPagination
              path={directoryPath(page.carbonPathname, parsed)}
              page={parsed.page}
              hasMore={hasMore}
            />
          </>
        ) : (
          <div className="browse-empty">
            <h2>No products found</h2>
            {canReset && <p>Try clearing your filters.</p>}
          </div>
        )
      }
    />
  )
}
