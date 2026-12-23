import "server-only"
import { cache } from "react"
import { connection } from "next/server"
import { getBrowseProducts } from "@/actions/public/browse/actions"
import { parseDiscoveryQuery } from "@/lib/site-search"
import { getSearchPlacements } from "@/lib/server/commerce/delivery"
import { matchingSearchPlacements } from "./discovery-results"

export type DirectoryPriority = {
  slug: string
  id: string
  token: string
  endsAt: number
}

// Tickets are request scoped. Only the ordered, relevant slugs enter the
// shared product cache, where all directory filters still apply.
const activeCampaigns = cache(async () => {
  await connection()
  return getSearchPlacements().catch(() => [])
})

export async function getDirectoryProducts(
  options: Parameters<typeof getBrowseProducts>[0],
) {
  const { text, tagsOnly } = parseDiscoveryQuery(options.query ?? "")
  const candidates = text
    ? matchingSearchPlacements(text, await activeCampaigns(), tagsOnly).filter(
        (item) => item.endsAt && item.endsAt > Date.now(),
      )
    : []
  const result = await getBrowseProducts(
    options,
    candidates.map(({ slug }) => slug),
  )
  const winner =
    (options.page ?? 1) === 1 && "prioritySlug" in result
      ? candidates.find((item) => item.slug === result.prioritySlug)
      : undefined
  const priority: DirectoryPriority | undefined = winner?.endsAt
    ? {
        slug: winner.slug,
        id: winner.id,
        token: winner.token,
        endsAt: winner.endsAt,
      }
    : undefined
  return { ...result, priority }
}
