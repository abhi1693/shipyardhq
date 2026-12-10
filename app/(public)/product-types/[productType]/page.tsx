import type { Metadata } from "next"
import { Suspense } from "react"

import { ProductTypePageContent } from "@/components/templates/public/product-types/product-type-page-content"
import {
  getProductTypePagePayload,
  getProductTypeStaticParams,
} from "@/lib/product-types/page-cache"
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
  if (!meta) return {}

  const payload = await getProductTypePagePayload(meta.slug, {
    sort: "new",
    page: 1,
    verified: false,
  })

  const description = payload?.total
    ? `Explore ${payload.total} ${meta.label.toLowerCase()} ${pluralize(payload.total, "product")} launching on ${BRAND_NAME}. ${meta.description}`
    : `Explore ${meta.label.toLowerCase()} product launches on ${BRAND_NAME}. ${meta.description}`

  const metadata = buildPageMetadata({
    title: `${meta.label} products and launches`,
    description,
    section: "Products",
    canonical: canonicalForInventoryCount({
      canonical: productTypePath(meta.slug),
      parent: PRODUCT_TYPES_PATH,
      productCount: payload?.total ?? 0,
    }),
  })

  return {
    ...metadata,
    robots: robotsForInventoryCount(payload?.total ?? 0),
  }
}

export default function ProductTypePage(
  props: Parameters<typeof ProductTypePageContent>[0],
) {
  return (
    <Suspense fallback={null}>
      <ProductTypePageContent {...props} />
    </Suspense>
  )
}
