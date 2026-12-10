import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import { directoryPath } from "@/lib/directory-url"
import { notFound } from "next/navigation"
import { BadgeDollarSign } from "lucide-react"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { TaxonomyDetailPage } from "@/components/templates/public/common/TaxonomyDetailPage"
import { TaxonomyTrafficStatsSidebar } from "@/components/templates/public/common/TaxonomyTrafficStatsSidebar"
import { getTaxonomySponsorProducts } from "@/components/templates/public/common/taxonomy-sponsors"
import { TaxonomyProductGridFeed } from "@/components/templates/public/common/TaxonomyProductGridFeed"
import { resolveTaxonomyReferenceDateIso } from "@/components/templates/public/common/TaxonomyProductRows"
import {
  getPricingModelMeta,
  type PricingModelSlug,
} from "@/lib/pricing/models"
import {
  parsePseoSearchParams,
  type PseoSearchParams,
  PSEO_PRODUCT_SLICE_PAGE_SIZE,
} from "@/lib/pseo/product-slices"
import { getPricingModelPagePayload } from "@/lib/pricing/page-cache"
import {
  BROWSE_PATH,
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
  pricingModelPath,
} from "@/lib/routes"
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
  const [payload, taxonomySponsors] = await Promise.all([
    getPricingModelPagePayload(pricingModelMeta.slug, parsed),
    getTaxonomySponsorProducts(),
  ])
  if (!payload || (parsed.page > 1 && !payload.products.length))
    return notFound()

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://shipyardhq.dev"
  ).replace(/\/$/, "")
  const pagePath = directoryPath(
    pricingModelPath(pricingModelMeta.slug),
    parsed,
  )
  const resultCount = payload.total
  const referenceDateIso = resolveTaxonomyReferenceDateIso(payload.products)

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${pricingModelMeta.label} pricing products`,
    description: `Browse ${resultCount} ${pluralize(resultCount, "product")} with ${pricingModelMeta.label.toLowerCase()} pricing on Shipyard.`,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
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
    <TaxonomyDetailPage
      carbonPathname={pagePath}
      title={pageTitle}
      description={pricingModelMeta.description}
      icon={
        <BadgeDollarSign className="h-10 w-10 text-[#c0ff00]" aria-hidden />
      }
      primaryCta={{
        href: MEMBER_PRODUCTS_ADD_PATH,
        label: "Launch with this pricing",
      }}
      secondaryCta={{
        href: PRICING_PATH,
        label: "Explore promotion tiers",
      }}
      tertiaryCta={{
        href: `${BROWSE_PATH}?pricingModel=${encodeURIComponent(pricingModelMeta.slug)}`,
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
              pricingModel: pricingModelMeta.slug,
            }}
            emptyTitle={`No ${pricingModelMeta.label.toLowerCase()} launches yet`}
          />
          <DirectoryPagination
            path={pagePath}
            page={parsed.page}
            hasMore={payload.hasMore}
          />
        </>
      }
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
      sponsorProducts={taxonomySponsors}
      trafficStats={<TaxonomyTrafficStatsSidebar />}
    />
  )
}
