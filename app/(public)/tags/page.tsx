import {
  directoryPageNumber,
  directoryPath,
  type DirectoryPageSearch,
} from "@/lib/directory-url"
import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { JsonLdScript } from "next-seo"
import { formatTagLabel } from "@/app/(public)/tags/_utils"
import {
  getTagDirectoryEntries,
  TAG_DIRECTORY_DEFAULT_PAGE_SIZE,
} from "@/actions/public/tags/actions"
import { DirectoryList } from "@/components/templates/public/common/DirectoryList"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import styles from "@/components/templates/public/categories/category-directory.module.css"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { HOME_PATH, TAGS_PATH, tagPath } from "@/lib/routes"
import { buildPageMetadata } from "@/lib/metadata"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { BRAND_NAME } from "@/lib/brand"

const PAGE_TITLE = "Browse Tags"
const DIRECTORY_ITEM_LIST_LIMIT = 20

type Props = { searchParams: DirectoryPageSearch }
export async function generateMetadata({ searchParams }: Props) {
  const page = directoryPageNumber((await searchParams).page)
  if (
    page > 1 &&
    (page - 1) * TAG_DIRECTORY_DEFAULT_PAGE_SIZE >=
      (await getTagDirectoryEntries()).length
  )
    notFound()
  return buildPageMetadata({
    title: PAGE_TITLE,
    description: `Explore ${BRAND_NAME} products by keyword, technology, and niche to find apps, SaaS tools, APIs, and startup launches faster.`,
    canonical: directoryPath(TAGS_PATH, { page }),
  })
}

export default function TagsIndexPage(props: Props) {
  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <h1 className={styles.title}>
          Browse tags<span aria-hidden="true">.</span>
        </h1>
        <Suspense
          fallback={
            <p className={styles.intro} role="status">
              Loading tags…
            </p>
          }
        >
          <DirectoryContent {...props} />
        </Suspense>
        <aside aria-label="Tag directory sidebar" className={styles.rail}>
          <div className={styles.ad} data-public-ad-slot>
            <CarbonAd pathname={TAGS_PATH} />
          </div>
        </aside>
      </div>
    </div>
  )
}

async function DirectoryContent({ searchParams }: Props) {
  const page = directoryPageNumber((await searchParams).page)
  const path = directoryPath(TAGS_PATH, { page })
  const offset = (page - 1) * TAG_DIRECTORY_DEFAULT_PAGE_SIZE
  const entries = (await getTagDirectoryEntries()).map((tag) => ({
    ...tag,
    name: formatTagLabel(tag.name),
  }))
  const totalTags = entries.length
  if (page > 1 && offset >= totalTags) notFound()
  const siteUrl = resolveSiteUrl()
  const pageUrl = `${siteUrl}${path}`
  const itemListId = `${pageUrl}#itemlist`
  const collectionPage = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#collection`,
    url: pageUrl,
    name: PAGE_TITLE,
    description: `Explore ${BRAND_NAME} products by keyword, technology, and niche across the launch directory.`,
    inLanguage: "en-US",
    numberOfItems: totalTags,
    isPartOf: {
      "@type": "WebSite",
      name: BRAND_NAME,
      url: siteUrl,
    },
    mainEntity: { "@id": itemListId },
  }
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": itemListId,
    name: `${BRAND_NAME} tag directory`,
    description: `Popular product tags, technologies, and launch niches indexed by ${BRAND_NAME}.`,
    numberOfItems: totalTags,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: entries
      .slice(offset, offset + DIRECTORY_ITEM_LIST_LIMIT)
      .map((item, index) => {
        const itemUrl = `${siteUrl}${tagPath(item.slug)}`

        return {
          "@type": "ListItem",
          position: offset + index + 1,
          url: itemUrl,
          item: {
            "@type": "CollectionPage",
            "@id": `${itemUrl}#collection`,
            name: item.name,
            url: itemUrl,
          },
        }
      }),
  }

  return (
    <>
      <p className={styles.intro}>
        Find products by technology, workflow, or topic.
      </p>
      <DirectoryList
        key={page}
        kind="tags"
        entries={entries}
        offset={offset}
        pageSize={TAG_DIRECTORY_DEFAULT_PAGE_SIZE}
      />
      <DirectoryPagination
        path={path}
        page={page}
        hasMore={offset + TAG_DIRECTORY_DEFAULT_PAGE_SIZE < totalTags}
      />
      <CoreStructuredData
        scriptKeyPrefix="tags"
        webPage={{ path, name: PAGE_TITLE }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: PAGE_TITLE, path: TAGS_PATH },
          ],
        }}
      />
      <JsonLdScript data={collectionPage} scriptKey="tags-collection-jsonld" />
      <JsonLdScript data={itemList} scriptKey="tags-itemlist-jsonld" />
    </>
  )
}
