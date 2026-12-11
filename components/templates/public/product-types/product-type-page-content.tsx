import { directoryPath } from "@/lib/directory-url"
import { notFound } from "next/navigation"
import { Boxes } from "lucide-react"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import {
  getProductTypeMeta,
  type ProductTypeSlug,
} from "@/lib/product-types/models"
import { TaxonomyListing } from "@/components/templates/public/common/TaxonomyListing"
import {
  getProductSlicePayload,
  PSEO_PRODUCT_SLICE_PAGE_SIZE,
  parsePseoSearchParams,
  type PseoSearchParams,
} from "@/lib/pseo/product-slices"
import { BROWSE_PATH, HOME_PATH, productTypePath } from "@/lib/routes"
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
  const payload = await getProductSlicePayload({
    filters: { productType: productTypeMeta.value },
    parsed,
  })

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://shipyardhq.dev"
  ).replace(/\/$/, "")
  const pagePath = productTypePath(productTypeMeta.slug)
  const resultCount = payload.total

  const canonical = directoryPath(pagePath, parsed)
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${productTypeMeta.label} products`,
    description: `Browse ${resultCount} ${pluralize(resultCount, "product")} built as ${productTypeMeta.label.toLowerCase()} on Shipyard.`,
    itemListOrder:
      parsed.sort === "az"
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListOrderDescending",
    itemListElement: payload.products.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: (parsed.page - 1) * PSEO_PRODUCT_SLICE_PAGE_SIZE + index + 1,
        siteUrl: baseUrl,
      }),
    ),
  }
  const pageTitle = `${productTypeMeta.label} products`

  return (
    <TaxonomyListing
      carbonPathname={pagePath}
      title={pageTitle}
      description={productTypeMeta.description}
      icon={<Boxes size={25} />}
      scope={{ productType: productTypeMeta.slug }}
      products={payload.products}
      total={payload.total}
      hasMore={payload.hasMore}
      parsed={parsed}
      feedTestId="product-type-feed-section"
      structuredData={
        <>
          <CoreStructuredData
            scriptKeyPrefix={`product-type-${productTypeMeta.slug}`}
            webPage={{
              path: canonical,
              name: pageTitle,
            }}
            breadcrumbs={{
              items: [
                { name: "Home", path: HOME_PATH },
                { name: "Browse", path: BROWSE_PATH },
                { name: productTypeMeta.label, path: canonical },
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
    />
  )
}
