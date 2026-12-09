import type { Metadata } from "next"
import { Suspense } from "react"

import { BrowsePageContent } from "@/components/templates/public/browse/page-content"
import { BrowsePageSkeleton } from "@/components/templates/public/browse/skeleton"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { buildPageMetadata } from "@/lib/metadata"
import { FILTERED_BROWSE_ROBOTS, hasBrowseSearchParams } from "@/lib/browse/seo"
import { BROWSE_PATH, HOME_PATH } from "@/lib/routes"

const PAGE_TITLE = "App Directory"

const baseMetadata = buildPageMetadata({
  title: PAGE_TITLE,
  description:
    "Browse product launches, SaaS tools, mobile apps, APIs, AI products, and startup projects by category.",
  canonical: BROWSE_PATH,
})

export async function generateMetadata(
  props: Parameters<typeof BrowsePageContent>[0],
): Promise<Metadata> {
  const params = await props.searchParams
  const robots = hasBrowseSearchParams(params)
    ? FILTERED_BROWSE_ROBOTS
    : undefined

  return {
    ...baseMetadata,
    robots,
  }
}

export default function BrowsePage(
  props: Parameters<typeof BrowsePageContent>[0],
) {
  return (
    <>
      <CoreStructuredData
        scriptKeyPrefix="browse"
        webPage={{ path: BROWSE_PATH, name: PAGE_TITLE }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: PAGE_TITLE, path: BROWSE_PATH },
          ],
        }}
      />
      <Suspense fallback={<BrowsePageSkeleton />}>
        <BrowsePageContent {...props} />
      </Suspense>
    </>
  )
}
