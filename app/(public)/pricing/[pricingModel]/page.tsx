import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import { notFound } from "next/navigation"
import { directoryPath } from "@/lib/directory-url"
import {
  getProductSlicePayload,
  parsePseoSearchParams,
} from "@/lib/pseo/product-slices"
import type { Metadata } from "next"
import { Suspense } from "react"

import { PricingModelPageContent } from "@/components/templates/public/pricing/pricing-model-page-content"
import { getPricingModelStaticParams } from "@/lib/pricing/page-cache"
import { getPricingModelMeta } from "@/lib/pricing/models"
import { buildPageMetadata } from "@/lib/metadata"
import {
  canonicalForInventoryCount,
  robotsForInventoryCount,
} from "@/lib/seo/indexing"
import { PRICING_PATH, pricingModelPath } from "@/lib/routes"
import { pluralize } from "@/lib/pluralize"

export const generateStaticParams = getPricingModelStaticParams

export async function generateMetadata(
  props: Parameters<typeof PricingModelPageContent>[0],
): Promise<Metadata> {
  const { pricingModel } = await props.params
  const meta = getPricingModelMeta(pricingModel)
  if (!meta) notFound()

  const parsed = parsePseoSearchParams(await props.searchParams)
  const payload = await getProductSlicePayload({
    filters: { pricingModel: meta.value },
    parsed,
  })

  const description = payload?.total
    ? `${payload.total} ${meta.label.toLowerCase()} ${pluralize(payload.total, "product")} to explore. ${meta.description}`
    : meta.description

  if (parsed.page > 1 && !payload?.products.length) notFound()
  const metadata = buildPageMetadata({
    title: `${meta.label} pricing products`,
    description,
    section: "Pricing",
    canonical: canonicalForInventoryCount({
      canonical: directoryPath(pricingModelPath(meta.slug), parsed),
      parent: PRICING_PATH,
      productCount: payload?.total ?? 0,
    }),
  })

  return {
    ...metadata,
    robots: robotsForInventoryCount(payload?.products.length ?? 0),
  }
}

export default function PricingModelPage(
  props: Parameters<typeof PricingModelPageContent>[0],
) {
  return (
    <Suspense fallback={<TaxonomyDetailSkeleton />}>
      <PricingModelPageContent {...props} />
    </Suspense>
  )
}
