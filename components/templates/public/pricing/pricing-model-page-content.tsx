import { notFound } from "next/navigation"
import { BadgeDollarSign } from "lucide-react"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import {
  getPricingModelMeta,
  type PricingModelSlug,
} from "@/lib/pricing/models"
import { TaxonomyListing } from "@/components/templates/public/common/TaxonomyListing"
import {
  getProductSlicePayload,
  parsePseoSearchParams,
  type PseoSearchParams,
} from "@/lib/pseo/product-slices"
import { HOME_PATH, PRICING_PATH, pricingModelPath } from "@/lib/routes"
import { buildProductListItem } from "@/lib/seo/product-list"
import { pluralize } from "@/lib/pluralize"

export async function PricingModelPageContent({
  params,
  searchParams,
}: {
  searchParams: Promise<PseoSearchParams>
  params: Promise<{ pricingModel: PricingModelSlug | string }>
}) {
  const { pricingModel } = await params
  const pricingModelMeta = getPricingModelMeta(pricingModel)
  if (!pricingModelMeta) return notFound()

  const parsed = parsePseoSearchParams(await searchParams)
  const payload = await getProductSlicePayload({
    filters: { pricingModel: pricingModelMeta.value },
    parsed,
  })

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://shipyardhq.dev"
  ).replace(/\/$/, "")
  const pagePath = pricingModelPath(pricingModelMeta.slug)
  const resultCount = payload.total

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${pricingModelMeta.label} pricing products`,
    description: `Browse ${resultCount} ${pluralize(resultCount, "product")} with ${pricingModelMeta.label.toLowerCase()} pricing on Shipyard.`,
    itemListOrder:
      parsed.sort === "az"
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListOrderDescending",
    itemListElement: payload.products.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: index + 1,
        siteUrl: baseUrl,
      }),
    ),
  }
  const pageTitle = `${pricingModelMeta.label} pricing products`

  return (
    <TaxonomyListing
      carbonPathname={pagePath}
      title={pageTitle}
      description={pricingModelMeta.description}
      icon={<BadgeDollarSign size={25} />}
      scope={{ pricingModel: pricingModelMeta.slug }}
      products={payload.products}
      total={payload.total}
      hasMore={payload.hasMore}
      parsed={parsed}
      feedTestId="pricing-model-feed-section"
      structuredData={
        <>
          <CoreStructuredData
            scriptKeyPrefix={`pricing-model-${pricingModelMeta.slug}`}
            webPage={{
              path: pagePath,
              name: pageTitle,
            }}
            breadcrumbs={{
              items: [
                { name: "Home", path: HOME_PATH },
                { name: "Pricing", path: PRICING_PATH },
                { name: pricingModelMeta.label, path: pagePath },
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
