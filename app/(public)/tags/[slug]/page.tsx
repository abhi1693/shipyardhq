import {
  directoryPath,
  directoryPageNumber,
  type DirectoryPageSearch,
} from "@/lib/directory-url"
import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import { Suspense } from "react"
import { Hash } from "lucide-react"
import { JsonLdScript } from "next-seo"

import { formatTagLabel } from "@/app/(public)/tags/_utils"
import {
  getKeywordTagBySlug,
  TAG_PRODUCTS_PAGE_SIZE,
  getKeywordTagSummaries,
} from "@/actions/public/tags/actions"
import type { HomepageFeedItem } from "@/lib/server/homepage/feed"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { TaxonomyDetailPage } from "@/components/templates/public/common/TaxonomyDetailPage"
import { TaxonomyTrafficStatsSidebar } from "@/components/templates/public/common/TaxonomyTrafficStatsSidebar"
import { getTaxonomySponsorProducts } from "@/components/templates/public/common/taxonomy-sponsors"
import {
  buildTaxonomyProductSections,
  TaxonomyProductSections,
} from "@/components/templates/public/common/TaxonomyProductRows"
import {
  BROWSE_PATH,
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
  TAGS_PATH,
  tagPath,
} from "@/lib/routes"
import { buildPageMetadata } from "@/lib/metadata"
import { getTagDetailPayload } from "@/lib/tags/page-cache"
import { toProductCardItem, toProductFeedItem } from "@/lib/products/card-item"
import { robotsForInventoryCount } from "@/lib/seo/indexing"
import { stableUnitInterval } from "@/lib/stable-random"
import { buildProductListItem } from "@/lib/seo/product-list"
import { resolveSiteUrl } from "@/lib/siteConfig"

export async function generateStaticParams() {
  const tags = await getKeywordTagSummaries()

  if (tags.length === 0) {
    return [{ slug: "build-validation" }]
  }

  return tags.map((tag) => ({
    slug: tag.slug,
  }))
}

export async function generateMetadata({
  params,
  searchParams,
}: TagPageProps): Promise<Metadata> {
  const { slug } = await params
  const page = directoryPageNumber((await searchParams).page)
  const summary = await getKeywordTagBySlug(slug)
  if (!summary || (page - 1) * TAG_PRODUCTS_PAGE_SIZE >= summary.productCount)
    notFound()
  const canonical = directoryPath(tagPath(summary.slug), { page })
  if (summary.slug !== slug) permanentRedirect(canonical)
  const label = formatTagLabel(summary.canonical || summary.keyword)
  const productCount = summary.productCount
  const metadata = buildPageMetadata({
    title: `${label} products and launches`,
    description:
      productCount > 0
        ? `Explore ${productCount} Shipyard product ${productCount === 1 ? "launch" : "launches"} tagged with ${label}, including apps, SaaS tools, APIs, and startup projects.`
        : `Explore Shipyard product launches tagged with ${label}, including apps, SaaS tools, APIs, and startup projects.`,
    section: "Tags",
    canonical,
  })

  return {
    ...metadata,
    robots: robotsForInventoryCount(productCount),
  }
}

interface TagPageProps {
  params: Promise<{ slug: string }>
  searchParams: DirectoryPageSearch
}

function resolveReferenceDateIso(
  items: HomepageFeedItem[],
  fallback?: Date | null,
) {
  for (const item of items) {
    const parsed = new Date(item.publishedAt ?? item.createdAt ?? "")
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
  }

  return fallback && !Number.isNaN(fallback.getTime())
    ? fallback.toISOString()
    : null
}

export default function TagDetailPage(props: TagPageProps) {
  return (
    <Suspense fallback={null}>
      <TagDetailPageContent {...props} />
    </Suspense>
  )
}

async function TagDetailPageContent({ params, searchParams }: TagPageProps) {
  const { slug } = await params

  const page = directoryPageNumber((await searchParams).page)
  const [payload, taxonomySponsors] = await Promise.all([
    getTagDetailPayload(slug, page),
    getTaxonomySponsorProducts(),
  ])
  if (!payload) {
    notFound()
  }

  const { summary, products } = payload
  if (summary.slug !== slug) {
    permanentRedirect(directoryPath(tagPath(summary.slug), { page }))
  }

  const tagLabel = formatTagLabel(summary.canonical || summary.keyword)
  const totalTaggedProducts = summary.productCount
  const pagePath = directoryPath(tagPath(summary.slug), { page })
  const pageDescription = `Explore ${totalTaggedProducts} Shipyard product ${totalTaggedProducts === 1 ? "launch" : "launches"} using the ${tagLabel} keyword. Browse related apps, SaaS tools, APIs, and startup projects.`

  if (page > 1 && !products.products.length) notFound()
  const tagProductItems = products.products.map((product) =>
    toProductCardItem(product),
  )
  const tagProductIdSet = new Set(tagProductItems.map((item) => item.id))

  const combinedFeedItems = tagProductItems
    .map((item) =>
      toProductFeedItem(
        item,
        stableUnitInterval(`tag-feed:${item.id}:${item.slug}`),
      ),
    )
    .sort((a, b) => {
      const aTime = new Date(a.createdAt ?? "").getTime()
      const bTime = new Date(b.createdAt ?? "").getTime()
      if (Number.isNaN(aTime) && Number.isNaN(bTime)) return 0
      if (Number.isNaN(aTime)) return 1
      if (Number.isNaN(bTime)) return -1
      return bTime - aTime
    })
  const referenceDateIso = resolveReferenceDateIso(
    combinedFeedItems,
    summary.lastUpdated,
  )

  const taggedCount = tagProductIdSet.size
  const feedSections = referenceDateIso
    ? buildTaxonomyProductSections(combinedFeedItems, referenceDateIso)
    : []
  const siteUrl = resolveSiteUrl()
  const pageUrl = `${siteUrl}${pagePath}`
  const itemListId = `${pageUrl}#itemlist`
  const collectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#collection`,
    url: pageUrl,
    name: `${tagLabel} product launches`,
    description: pageDescription,
    inLanguage: "en-US",
    keywords: [tagLabel, summary.canonical, summary.keyword]
      .filter(Boolean)
      .join(", "),
    numberOfItems: taggedCount,
    about: {
      "@type": "Thing",
      name: tagLabel,
    },
    isPartOf: {
      "@type": "WebSite",
      name: "Shipyard",
      url: siteUrl,
    },
    mainEntity: { "@id": itemListId },
    ...(referenceDateIso ? { dateModified: referenceDateIso } : {}),
  }
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": itemListId,
    name: `${tagLabel} product launches`,
    description: pageDescription,
    numberOfItems: taggedCount,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: tagProductItems.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: (page - 1) * TAG_PRODUCTS_PAGE_SIZE + index + 1,
        siteUrl,
      }),
    ),
  }

  return (
    <TaxonomyDetailPage
      carbonPathname={pagePath}
      title={tagLabel}
      description={pageDescription}
      icon={<Hash className="h-10 w-10 text-[#c0ff00]" aria-hidden />}
      primaryCta={{
        href: MEMBER_PRODUCTS_ADD_PATH,
        label: "Launch with this keyword",
      }}
      secondaryCta={{
        href: PRICING_PATH,
        label: "Explore promotion tiers",
      }}
      tertiaryCta={{
        href: `${BROWSE_PATH}?tag=${encodeURIComponent(summary.slug)}`,
        label: "Trending this week",
      }}
      stats={[
        { label: "Total Products", value: totalTaggedProducts },
        { label: "Tagged", value: taggedCount },
        { label: "Launches", value: combinedFeedItems.length },
      ]}
      feed={
        <div className="space-y-6">
          <h2 className="sr-only">Tag feed</h2>
          {combinedFeedItems.length > 0 ? (
            <TaxonomyProductSections sections={feedSections} />
          ) : (
            <div className="rounded-lg border border-[#e2e8f0] bg-white p-8 text-center text-sm text-[#43474c]">
              No launches use this keyword yet. Check back soon.
            </div>
          )}
          <DirectoryPagination
            path={pagePath}
            page={page}
            hasMore={products.hasMore}
          />
          {taggedCount > 0 ? (
            <p className="text-center text-xs uppercase tracking-[0.2em] text-muted-foreground/80">
              Showing {new Intl.NumberFormat().format(taggedCount)} tagged
              product{taggedCount === 1 ? "" : "s"}
            </p>
          ) : null}
        </div>
      }
      feedTestId="tag-feed-section"
      structuredData={
        <>
          <CoreStructuredData
            scriptKeyPrefix={`tag-${summary.slug}`}
            webPage={{
              path: pagePath,
              name: `${tagLabel} product launches`,
              description: pageDescription,
              keywords: [tagLabel, summary.canonical, summary.keyword],
            }}
            breadcrumbs={{
              items: [
                { name: "Home", path: HOME_PATH },
                { name: "Tags", path: TAGS_PATH },
                { name: tagLabel, path: pagePath },
              ],
            }}
          />
          <JsonLdScript
            data={collectionPage}
            scriptKey={`tag-${summary.slug}-collection-jsonld`}
          />
          {taggedCount > 0 ? (
            <JsonLdScript
              data={itemList}
              scriptKey={`tag-${summary.slug}-itemlist-jsonld`}
            />
          ) : null}
        </>
      }
      sponsorProducts={taxonomySponsors}
      trafficStats={<TaxonomyTrafficStatsSidebar />}
    />
  )
}
