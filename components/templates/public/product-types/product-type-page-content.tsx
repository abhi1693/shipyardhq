import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import { directoryPath } from "@/lib/directory-url"
import { notFound } from "next/navigation"
import { Boxes } from "lucide-react"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { TaxonomyDetailPage } from "@/components/templates/public/common/TaxonomyDetailPage"
import { TaxonomyTrafficStatsSidebar } from "@/components/templates/public/common/TaxonomyTrafficStatsSidebar"
import { getTaxonomySponsorProducts } from "@/components/templates/public/common/taxonomy-sponsors"
import { TaxonomyProductGridFeed } from "@/components/templates/public/common/TaxonomyProductGridFeed"
import { resolveTaxonomyReferenceDateIso } from "@/components/templates/public/common/TaxonomyProductRows"
import {
  getProductTypeMeta,
  type ProductTypeSlug,
} from "@/lib/product-types/models"
import {
  parsePseoSearchParams,
  type PseoSearchParams,
  PSEO_PRODUCT_SLICE_PAGE_SIZE,
} from "@/lib/pseo/product-slices"
import { getProductTypePagePayload } from "@/lib/product-types/page-cache"
import {
  BROWSE_PATH,
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
  productTypePath,
} from "@/lib/routes"
import { buildProductListItem } from "@/lib/seo/product-list"
import { pluralize } from "@/lib/pluralize"

export async function ProductTypePageContent({
  params,
  searchParams,
}: {
  searchParams: Promise<PseoSearchParams>
  params: Promise<{ productType: ProductTypeSlug | string }>
}) {
  const { productType } = await params
  const productTypeMeta = getProductTypeMeta(productType)
  if (!productTypeMeta) return notFound()

  const parsed = parsePseoSearchParams(await searchParams)
  const [payload, taxonomySponsors] = await Promise.all([
    getProductTypePagePayload(productTypeMeta.slug, parsed),
    getTaxonomySponsorProducts(),
  ])
  if (!payload || (parsed.page > 1 && !payload.products.length))
    return notFound()

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://shipyardhq.dev"
  ).replace(/\/$/, "")
  const pagePath = directoryPath(productTypePath(productTypeMeta.slug), parsed)
  const resultCount = payload.total
  const referenceDateIso = resolveTaxonomyReferenceDateIso(payload.products)

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${productTypeMeta.label} products`,
    description: `Browse ${resultCount} ${pluralize(resultCount, "product")} built as ${productTypeMeta.label.toLowerCase()} on Shipyard.`,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: payload.products.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: index + 1,
        siteUrl: baseUrl,
      }),
    ),
  }
  const pageTitle = `${productTypeMeta.label} products`

  return (
    <TaxonomyDetailPage
      carbonPathname={pagePath}
      title={pageTitle}
      description={productTypeMeta.description}
      icon={<Boxes className="h-10 w-10 text-[#c0ff00]" aria-hidden />}
      primaryCta={{
        href: MEMBER_PRODUCTS_ADD_PATH,
        label: "Launch this product type",
      }}
      secondaryCta={{
        href: PRICING_PATH,
        label: "Explore promotion tiers",
      }}
      tertiaryCta={{
        href: `${BROWSE_PATH}?productType=${encodeURIComponent(productTypeMeta.slug)}`,
        label: "Trending this week",
      }}
      stats={[
        { label: "Total Products", value: payload.total },
        {
          label: "Featured",
          value: payload.products.filter((product) => product.sponsored).length,
        },
      ]}
      feed={
        <>
          <TaxonomyProductGridFeed
            key={pagePath}
            products={payload.products}
            hasMore={payload.hasMore}
            initialPage={parsed.page + 1}
            pageSize={PSEO_PRODUCT_SLICE_PAGE_SIZE}
            referenceDateIso={referenceDateIso}
            searchParams={{
              sort: parsed.sort,
              q: parsed.query,
              verified: parsed.verified,
              productType: productTypeMeta.slug,
            }}
            emptyTitle={`No ${productTypeMeta.label.toLowerCase()} launches yet`}
          />
          <DirectoryPagination
            path={pagePath}
            page={parsed.page}
            hasMore={payload.hasMore}
          />
        </>
      }
      feedTestId="product-type-feed-section"
      structuredData={
        <>
          <CoreStructuredData
            scriptKeyPrefix={`product-type-${productTypeMeta.slug}`}
            webPage={{
              path: pagePath,
              name: pageTitle,
            }}
            breadcrumbs={{
              items: [
                { name: "Home", path: HOME_PATH },
                { name: "Browse", path: BROWSE_PATH },
                { name: productTypeMeta.label, path: pagePath },
              ],
            }}
          />
          <script
            type="application/ld+json"
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
          />
        </>
      }
      sponsorProducts={taxonomySponsors}
      trafficStats={<TaxonomyTrafficStatsSidebar />}
    />
  )
}
