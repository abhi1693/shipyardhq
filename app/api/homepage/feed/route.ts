import { NextResponse } from "next/server"

import { getHomepageFeedView } from "@/lib/server/homepage/feed"
import { HOMEPAGE_FEED_PAGE_SIZE } from "@/lib/homepage/feed-constants"
import { DEFAULT_HOMEPAGE_FEED_VIEW } from "@/lib/homepage/feed-views"
import { isHomepageLaunchPeriod } from "@/lib/homepage/launch-periods"

function normalizePositiveInteger(value: string | null, fallback: number) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback
  return Math.floor(parsed)
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const page = normalizePositiveInteger(url.searchParams.get("page"), 1)
  const pageSize = normalizePositiveInteger(
    url.searchParams.get("pageSize"),
    HOMEPAGE_FEED_PAGE_SIZE,
  )
  const rawLaunchPeriod = url.searchParams.get("launchPeriod")
  const launchPeriod = isHomepageLaunchPeriod(rawLaunchPeriod)
    ? rawLaunchPeriod
    : null
  const excludeProductIds = url.searchParams
    .getAll("excludeProductId")
    .filter(Boolean)

  try {
    const result = await getHomepageFeedView({
      page,
      pageSize,
      excludeProductIds,
      view: DEFAULT_HOMEPAGE_FEED_VIEW,
      launchWindow: "homepage",
      launchPeriod,
    })

    return NextResponse.json(result, {
      headers: {
        "cache-control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    })
  } catch (error) {
    console.error("[homepage] failed to fetch feed page", error)
    return NextResponse.json(
      {
        items: [],
        page,
        pageSize,
        hasMore: false,
        nextPage: null,
        launchPeriod: null,
      },
      { status: 200 },
    )
  }
}
