import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import { notFound } from "next/navigation"
import { directoryPath } from "@/lib/directory-url"
import {
  getProductSlicePayload,
  parsePseoSearchParams,
} from "@/lib/pseo/product-slices"
import type { Metadata } from "next"
import { Suspense } from "react"

import { PlatformPageContent } from "@/components/templates/public/platforms/page-content"
import { getPlatformMeta } from "@/lib/platforms/config"
import { getPlatformStaticParams } from "@/lib/platforms/page-cache"
import { buildPageMetadata } from "@/lib/metadata"
import {
  canonicalForInventoryCount,
  robotsForInventoryCount,
} from "@/lib/seo/indexing"
import { PLATFORMS_PATH, platformPath } from "@/lib/routes"
import { BRAND_NAME } from "@/lib/brand"

export const generateStaticParams = getPlatformStaticParams

export async function generateMetadata(
  props: Parameters<typeof PlatformPageContent>[0],
): Promise<Metadata> {
  const { platform } = await props.params
  const platformMeta = getPlatformMeta(platform)
  if (!platformMeta) notFound()

  const parsed = parsePseoSearchParams(await props.searchParams)
  const payload = await getProductSlicePayload({
    filters: { platform: platformMeta.value },
    parsed,
  })

  if (parsed.page > 1 && !payload?.products.length) notFound()
  const metadata = buildPageMetadata({
    title: `${platformMeta.label} products and launches`,
    description:
      payload && payload.total > 0
        ? `Discover ${payload.total} ${platformMeta.label} ${payload.total === 1 ? "product" : "products"} launching on ${BRAND_NAME}. ${platformMeta.description}`
        : `Discover ${platformMeta.label} product launches on ${BRAND_NAME}. ${platformMeta.description}`,
    section: "Platforms",
    canonical: canonicalForInventoryCount({
      canonical: directoryPath(platformPath(platformMeta.slug), parsed),
      parent: PLATFORMS_PATH,
      productCount: payload?.total ?? 0,
    }),
  })

  return {
    ...metadata,
    robots: robotsForInventoryCount(payload?.products.length ?? 0),
  }
}

export default function PlatformPage(
  props: Parameters<typeof PlatformPageContent>[0],
) {
  return (
    <Suspense fallback={<TaxonomyDetailSkeleton />}>
      <PlatformPageContent {...props} />
    </Suspense>
  )
}
