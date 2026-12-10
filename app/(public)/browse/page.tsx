import type { Metadata } from "next"
import { Suspense } from "react"

import { BrowsePageContent } from "@/components/templates/public/browse/page-content"
import { BrowsePageSkeleton } from "@/components/templates/public/browse/skeleton"
import { getBrowseResult } from "@/lib/browse/cache"
import { browsePathFromParams, type BrowseSearchParams } from "@/lib/browse/seo"
import { buildPageMetadata } from "@/lib/metadata"
import { robotsForInventoryCount } from "@/lib/seo/indexing"

type BrowseProps = { searchParams: Promise<BrowseSearchParams> }

export async function generateMetadata({
  searchParams,
}: BrowseProps): Promise<Metadata> {
  const canonical = browsePathFromParams(await searchParams)
  const { pageTitle, total } = await getBrowseResult(canonical)
  return {
    ...buildPageMetadata({
      title: pageTitle,
      canonical,
      description: `Browse ${total} matching product launches on Shipyard. ${pageTitle}.`,
    }),
    robots: robotsForInventoryCount(total),
  }
}

export default function BrowsePage(props: BrowseProps) {
  return (
    <Suspense fallback={<BrowsePageSkeleton />}>
      <BrowsePageContent {...props} />
    </Suspense>
  )
}
