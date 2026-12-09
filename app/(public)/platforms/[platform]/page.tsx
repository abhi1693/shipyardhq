import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import type { Metadata } from "next"
import { Suspense } from "react"

import { PlatformPageContent } from "@/components/templates/public/platforms/page-content"
import { getPlatformMeta } from "@/lib/platforms/config"
import { getPlatformStaticParams } from "@/lib/platforms/page-cache"
import { buildPageMetadata } from "@/lib/metadata"
import {
  getProductSliceTotal,
  pseoCanonicalForTotal,
  pseoRobotsForTotal,
} from "@/lib/pseo/product-slices"
import { PLATFORMS_PATH, platformPath } from "@/lib/routes"
import { BRAND_NAME } from "@/lib/brand"

export function generateStaticParams() {
  return getPlatformStaticParams()
}

export async function generateMetadata(
  props: Parameters<typeof PlatformPageContent>[0],
): Promise<Metadata> {
  const { platform } = await props.params
  const platformMeta = getPlatformMeta(platform)
  if (!platformMeta) return {}

  const total = await getProductSliceTotal({ platform: platformMeta.value })

  const metadata = buildPageMetadata({
    title: `${platformMeta.label} products and launches`,
    description:
      total > 0
        ? `Discover ${total} ${platformMeta.label} ${total === 1 ? "product" : "products"} launching on ${BRAND_NAME}. ${platformMeta.description}`
        : `Discover ${platformMeta.label} product launches on ${BRAND_NAME}. ${platformMeta.description}`,
    section: "Platforms",
    canonical: pseoCanonicalForTotal(
      platformPath(platformMeta.slug),
      PLATFORMS_PATH,
      total,
    ),
  })

  return {
    ...metadata,
    robots: pseoRobotsForTotal(total),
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
