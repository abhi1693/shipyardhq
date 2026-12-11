import { directoryPath } from "@/lib/directory-url"
import { notFound } from "next/navigation"
import { Globe2 } from "lucide-react"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { getPlatformMeta } from "@/lib/platforms/config"
import { TaxonomyListing } from "@/components/templates/public/common/TaxonomyListing"
import {
  getProductSlicePayload,
  PSEO_PRODUCT_SLICE_PAGE_SIZE,
  parsePseoSearchParams,
  type PseoSearchParams,
} from "@/lib/pseo/product-slices"
import { HOME_PATH, platformPath } from "@/lib/routes"
import { buildProductListItem } from "@/lib/seo/product-list"
import { pluralize } from "@/lib/pluralize"

export async function PlatformPageContent({
  params,
  searchParams,
}: {
  searchParams: Promise<PseoSearchParams>
  params: Promise<{ platform: string }>
}) {
  const { platform } = await params
  const platformMeta = getPlatformMeta(platform)
  if (!platformMeta) return notFound()

  const parsed = parsePseoSearchParams(await searchParams)
  const payload = await getProductSlicePayload({
    filters: { platform: platformMeta.value },
    parsed,
  })

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://shipyardhq.dev"
  ).replace(/\/$/, "")
  const pagePath = platformPath(platformMeta.slug)
  const resultCount = payload.total

  const canonical = directoryPath(pagePath, parsed)
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${platformMeta.label} products`,
    description: `Browse ${resultCount} ${pluralize(resultCount, "product")} built for ${platformMeta.label}.`,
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
  const pageTitle = `${platformMeta.label} products`

  return (
    <TaxonomyListing
      carbonPathname={pagePath}
      title={pageTitle}
      description={platformMeta.description}
      icon={<Globe2 size={25} />}
      scope={{ platform: platformMeta.slug }}
      products={payload.products}
      total={payload.total}
      hasMore={payload.hasMore}
      parsed={parsed}
      feedTestId="platform-feed-section"
      structuredData={
        <>
          <CoreStructuredData
            scriptKeyPrefix={`platform-${platformMeta.slug}`}
            webPage={{ path: canonical, name: pageTitle }}
            breadcrumbs={{
              items: [
                { name: "Home", path: HOME_PATH },
                { name: platformMeta.label, path: canonical },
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
