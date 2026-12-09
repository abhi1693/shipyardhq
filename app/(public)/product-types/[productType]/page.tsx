import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import type { Metadata } from "next"
import { Suspense } from "react"

import { ProductTypePageContent } from "@/components/templates/public/product-types/product-type-page-content"
import { getProductTypeStaticParams } from "@/lib/product-types/page-cache"
import { getProductTypeMeta } from "@/lib/product-types/models"
import { buildPageMetadata } from "@/lib/metadata"
import { PRODUCT_TYPES_PATH, productTypePath } from "@/lib/routes"
import {
  getProductSliceTotal,
  pseoCanonicalForTotal,
  pseoRobotsForTotal,
} from "@/lib/pseo/product-slices"
import { pluralize } from "@/lib/pluralize"
import { BRAND_NAME } from "@/lib/brand"

export function generateStaticParams() {
  return getProductTypeStaticParams()
}

export async function generateMetadata(
  props: Parameters<typeof ProductTypePageContent>[0],
): Promise<Metadata> {
  const { productType } = await props.params
  const meta = getProductTypeMeta(productType)
  if (!meta) return {}

  const total = await getProductSliceTotal({ productType: meta.value })

  const description = total
    ? `Explore ${total} ${meta.label.toLowerCase()} ${pluralize(total, "product")} launching on ${BRAND_NAME}. ${meta.description}`
    : `Explore ${meta.label.toLowerCase()} product launches on ${BRAND_NAME}. ${meta.description}`

  const metadata = buildPageMetadata({
    title: `${meta.label} products and launches`,
    description,
    section: "Products",
    canonical: pseoCanonicalForTotal(
      productTypePath(meta.slug),
      PRODUCT_TYPES_PATH,
      total,
    ),
  })

  return {
    ...metadata,
    robots: pseoRobotsForTotal(total),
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
