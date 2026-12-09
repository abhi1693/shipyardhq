import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { Hash } from "lucide-react"
import { JsonLdScript } from "next-seo"

import { formatTagLabel } from "@/app/(public)/tags/_utils"
import {
  getKeywordTagBySlug,
  TAG_PRODUCTS_PAGE_SIZE,
  getKeywordTagSummaries,
} from "@/actions/public/tags/actions"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { DirectoryProductFeed } from "@/components/templates/public/common/DirectoryProductFeed"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { HOME_PATH, TAGS_PATH, tagPath } from "@/lib/routes"
import "@/components/templates/public/browse/product-rows.css"
import styles from "@/components/templates/public/categories/detail/detail.module.css"
import { buildPageMetadata } from "@/lib/metadata"
import { getTagDetailPayload } from "@/lib/tags/page-cache"
import { stripLegacyKeywordHash } from "@/lib/tags"
import { tagRobotsForProductCount } from "@/lib/tags/indexing"
import { canonicalForInventoryCount } from "@/lib/seo/indexing"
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
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const canonicalSlug = stripLegacyKeywordHash(slug) || slug
  const summary = await getKeywordTagBySlug(slug)
  const label = formatTagLabel(
    summary?.canonical || summary?.keyword || canonicalSlug,
  )
  const productCount = summary?.productCount ?? 0
  const metadata = buildPageMetadata({
    title: `${label} products and launches`,
    description:
      productCount > 0
        ? `Explore ${productCount} Shipyard product ${productCount === 1 ? "launch" : "launches"} tagged with ${label}, including apps, SaaS tools, APIs, and startup projects.`
        : `Explore Shipyard product launches tagged with ${label}, including apps, SaaS tools, APIs, and startup projects.`,
    section: "Tags",
    canonical: canonicalForInventoryCount({
      canonical: tagPath(summary?.slug || canonicalSlug),
      parent: TAGS_PATH,
      productCount,
    }),
  })

  return {
    ...metadata,
    robots: tagRobotsForProductCount(productCount),
  }
}

interface TagPageProps {
  params: Promise<{ slug: string }>
}

export default function TagDetailPage(props: TagPageProps) {
  return (
    <Suspense
      fallback={
        <div className={styles.page}>
          <div className={styles.shell}>
            <p role="status" className={styles.intro}>
              Loading tag…
            </p>
          </div>
        </div>
      }
    >
      <TagDetailPageContent {...props} />
    </Suspense>
  )
}

async function TagDetailPageContent({ params }: TagPageProps) {
  const { slug } = await params

  const payload = await getTagDetailPayload(slug, 1)
  if (!payload) {
    redirect("/tags")
  }

  const { summary, products } = payload
  if (summary.slug !== slug) {
    redirect(tagPath(summary.slug))
  }

  const tagLabel = formatTagLabel(summary.canonical || summary.keyword)
  const totalTaggedProducts = summary.productCount
  const pagePath = tagPath(summary.slug)
  const pageDescription = `Explore ${totalTaggedProducts} Shipyard product ${totalTaggedProducts === 1 ? "launch" : "launches"} using the ${tagLabel} keyword. Browse related apps, SaaS tools, APIs, and startup projects.`

  const tagProductItems = products.products
  const referenceDateIso = summary.lastUpdated?.toISOString()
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
    numberOfItems: totalTaggedProducts,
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
    numberOfItems: totalTaggedProducts,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: tagProductItems.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: index + 1,
        siteUrl,
      }),
    ),
  }

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.intro}>
          <div className={styles.title}>
            <span aria-hidden="true" className={styles.icon}>
              <Hash size={27} />
            </span>
            <h1>
              {tagLabel}
              <span aria-hidden="true">.</span>
            </h1>
          </div>
        </header>
        <section
          className={styles.feed}
          aria-label="Tagged products"
          data-testid="tag-feed-section"
        >
          <div className={styles.listHeading}>
            <h2>
              {totalTaggedProducts.toLocaleString("en-US")}{" "}
              {totalTaggedProducts === 1 ? "product" : "products"}
            </h2>
            {totalTaggedProducts > 0 && <span>Pricing</span>}
          </div>
          <DirectoryProductFeed
            key={summary.slug}
            kind="tag"
            slug={summary.slug}
            initialProducts={tagProductItems}
            initialPage={products.hasMore ? 2 : null}
            pageSize={TAG_PRODUCTS_PAGE_SIZE}
          />
        </section>
        <aside aria-label="Tag sidebar" className={styles.rail}>
          <div className={styles.ad} data-public-ad-slot>
            <CarbonAd pathname={pagePath} />
          </div>
        </aside>
      </div>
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
      {totalTaggedProducts > 0 ? (
        <JsonLdScript
          data={itemList}
          scriptKey={`tag-${summary.slug}-itemlist-jsonld`}
        />
      ) : null}
    </div>
  )
}
