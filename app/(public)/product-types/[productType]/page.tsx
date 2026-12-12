import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import { notFound } from "next/navigation"
import { directoryPath } from "@/lib/directory-url"
import {
  getProductSlicePayload,
  parsePseoSearchParams,
} from "@/lib/pseo/product-slices"
import type { Metadata } from "next"
import { Suspense } from "react"

import { ProductTypePageContent } from "@/components/templates/public/product-types/product-type-page-content"
import { getProductTypeStaticParams } from "@/lib/product-types/page-cache"
import { getProductTypeMeta } from "@/lib/product-types/models"
import { buildPageMetadata } from "@/lib/metadata"
import { PRODUCT_TYPES_PATH, productTypePath } from "@/lib/routes"
import {
  canonicalForInventoryCount,
  robotsForInventoryCount,
} from "@/lib/seo/indexing"
import { pluralize } from "@/lib/pluralize"
import { BRAND_NAME } from "@/lib/brand"

export const generateStaticParams = getProductTypeStaticParams

export async function generateMetadata(
  props: Parameters<typeof ProductTypePageContent>[0],
): Promise<Metadata> {
  const { productType } = await props.params
  const meta = getProductTypeMeta(productType)
  if (!meta) notFound()

  const parsed = parsePseoSearchParams(await props.searchParams)
  const payload = await getProductSlicePayload({
    filters: { productType: meta.value },
    parsed,
  })

  const description = payload?.total
    ? `Explore ${payload.total} ${meta.label.toLowerCase()} ${pluralize(payload.total, "product")} launching on ${BRAND_NAME}. ${meta.description}`
    : `Explore ${meta.label.toLowerCase()} product launches on ${BRAND_NAME}. ${meta.description}`

  if (parsed.page > 1 && !payload?.products.length) notFound()
  const metadata = buildPageMetadata({
    title: `${meta.label} products and launches`,
    description,
    section: "Products",
    canonical: canonicalForInventoryCount({
      canonical: directoryPath(productTypePath(meta.slug), parsed),
      parent: PRODUCT_TYPES_PATH,
      productCount: payload?.total ?? 0,
    }),
  })

  return {
    ...metadata,
    robots: robotsForInventoryCount(payload?.products.length ?? 0),
  }
}

export default function ProductTypePage(
  props: Parameters<typeof ProductTypePageContent>[0],
) {
  return (
    <Suspense fallback={<TaxonomyDetailSkeleton />}>
      <ProductTypePageContent {...props} />
    </Suspense>
  )
}
