import { ImageResponse } from "next/og"
import { getSubmissionDirectories } from "@/lib/server/submissionDirectories"
import { getListing } from "@/lib/directories/collections"
import { categoryLabels, pricingLabels } from "@/lib/directories/catalog"
import { readingFor, guideTitle } from "@/lib/directories/content"
import { directoryCovers } from "@/lib/directories/media"
import { directoryCard } from "./card"

// Resolve only known catalog routes. Image text and artwork never come from
// arbitrary query strings, remote image URLs or user-provided filesystem paths.
async function getCard(path: string[]) {
  const key = path.join("/")
  if (!/^(?:catalog|(?:collections|guides)\/[a-z0-9-]+)\.png$/.test(key))
    return null
  const entries = await getSubmissionDirectories()
  const [kind, slug] = key.slice(0, -4).split("/")
  if (kind === "guides") {
    const item = entries.find((entry) => entry.slug === slug)
    if (!item) return null
    return {
      title: guideTitle(item),
      subtitle: item.summary,
      label:
        categoryLabels[item.category] + "  ·  " + pricingLabels[item.pricing],
      artwork: item.cover ?? readingFor(item).cover,
      customCover: Boolean(item.cover),
    }
  }
  const listing = getListing(entries, slug)
  if (!listing) return null
  return {
    title: listing.title,
    subtitle: listing.description,
    label:
      listing.items.length +
      " " +
      (listing.items.length === 1 ? "directory" : "directories"),
    artwork:
      slug &&
      ["dofollow", "free-dofollow", "no-backlink", "highest-dr"].includes(slug)
        ? directoryCovers.links
        : directoryCovers.catalog,
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const data = await getCard((await params).path)
  if (!data)
    return new Response("Not found", {
      status: 404,
      headers: { "X-Robots-Tag": "noindex" },
    })
  return new ImageResponse(await directoryCard(data), {
    width: 1200,
    height: 630,
    headers: {
      "Cache-Control":
        "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
