import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import type { Metadata } from "next"
import { Suspense } from "react"

import { PricingModelPageContent } from "@/components/templates/public/pricing/pricing-model-page-content"
import { getPricingModelStaticParams } from "@/lib/pricing/page-cache"
import { getPricingModelMeta } from "@/lib/pricing/models"
import { buildPageMetadata } from "@/lib/metadata"
import {
  getProductSliceTotal,
  pseoCanonicalForTotal,
  pseoRobotsForTotal,
} from "@/lib/pseo/product-slices"
import { PRICING_PATH, pricingModelPath } from "@/lib/routes"
import { pluralize } from "@/lib/pluralize"

export function generateStaticParams() {
  return getPricingModelStaticParams()
}

export async function generateMetadata(
  props: Parameters<typeof PricingModelPageContent>[0],
): Promise<Metadata> {
  const { pricingModel } = await props.params
  const meta = getPricingModelMeta(pricingModel)
  if (!meta) return {}

  const total = await getProductSliceTotal({ pricingModel: meta.value })

  const description = total
    ? `${total} ${meta.label.toLowerCase()} ${pluralize(total, "product")} to explore. ${meta.description}`
    : meta.description

  const metadata = buildPageMetadata({
    title: `${meta.label} pricing products`,
    description,
    section: "Pricing",
    canonical: pseoCanonicalForTotal(
      pricingModelPath(meta.slug),
      PRICING_PATH,
      total,
    ),
  })

  return {
    ...metadata,
    robots: pseoRobotsForTotal(total),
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
