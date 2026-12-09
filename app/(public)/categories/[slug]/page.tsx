import type { Metadata } from "next"
import { Suspense } from "react"
import { JsonLdScript } from "next-seo"

import {
  CategoryDetailFallback,
  CategoryDetailPageContent,
} from "@/components/templates/public/categories/detail/page-content"
import { getCategoriesPagePayload } from "@/lib/categories/cache"
import { buildMetaDescription, buildPageMetadata } from "@/lib/metadata"
import {
  pseoCanonicalForTotal,
  pseoRobotsForTotal,
} from "@/lib/pseo/product-slices"
import { getCategoryDetailListing } from "@/lib/categories/page-cache"
import { getCategoryDirectoryEntries } from "@/lib/server/catalog"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { CATEGORIES_PATH, HOME_PATH, categoryPath } from "@/lib/routes"
import { pluralize } from "@/lib/pluralize"
import { buildProductListItem } from "@/lib/seo/product-list"
import { resolveSiteUrl } from "@/lib/siteConfig"

export async function generateStaticParams() {
  const categories = await getCategoryDirectoryEntries()
  return categories.map(({ slug }) => ({ slug }))
}

export async function generateMetadata(
  props: Parameters<typeof CategoryDetailPageContent>[0],
): Promise<Metadata> {
  const { slug } = await props.params
  const { categories } = await getCategoriesPagePayload()
  const category = categories.find((entry) => entry.slug === slug)
  if (!category) return {}

  const productCount = category.count
  const fallbackDescription = `Explore ${productCount.toLocaleString("en-US")} ${pluralize(
    productCount,
    "product",
  )} in ${category.name}. Discover launch-ready tools, compare makers, and find new products on Shipyard.`
  const categoryDescription = category.description?.trim()
  const description =
    buildMetaDescription(
      categoryDescription
        ? `${categoryDescription} Browse ${productCount.toLocaleString("en-US")} ${pluralize(
            productCount,
            "product",
          )} curated for makers comparing launch-ready apps, SaaS tools, APIs, and startup products.`
        : fallbackDescription,
      fallbackDescription,
    ) ?? fallbackDescription
  const canonical = pseoCanonicalForTotal(
    categoryPath(slug),
    CATEGORIES_PATH,
    productCount,
  )

  const metadata = buildPageMetadata({
    title: category.name,
    section: "Categories",
    description,
    canonical,
    openGraph: {
      url: canonical,
      description,
    },
    twitter: {
      description,
    },
  })

  return {
    ...metadata,
    robots: pseoRobotsForTotal(productCount),
  }
}

export default function CategoryPage(
  props: Parameters<typeof CategoryDetailPageContent>[0],
) {
  const paramsPromise = props.params
  return (
    <Suspense fallback={<CategoryDetailFallback />}>
      <CategoryStructuredData params={paramsPromise} />
      <CategoryDetailPageContent {...props} />
    </Suspense>
  )
}

async function CategoryStructuredData({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getCategoryDetailListing(slug)
  if (!payload) return null

  const path = categoryPath(slug)
  const siteUrl = resolveSiteUrl()
  const pageUrl = `${siteUrl}${path}`
  const categoryName = payload.category.name || "Category"
  const breadcrumbs = [
    { name: "Home", path: HOME_PATH },
    { name: "Categories", path: CATEGORIES_PATH },
    { name: categoryName, path },
  ]
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${pageUrl}#itemlist`,
    name: `${categoryName} products`,
    description: `Browse ${payload.total} ${pluralize(
      payload.total,
      "product",
    )} in ${categoryName} on Shipyard.`,
    numberOfItems: payload.total,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: payload.products.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: index + 1,
        siteUrl,
        categoryName,
      }),
    ),
  }

  return (
    <>
      <CoreStructuredData
        scriptKeyPrefix={`category-${slug}`}
        webPage={{ path, name: categoryName }}
        breadcrumbs={{ items: breadcrumbs }}
      />
      <JsonLdScript
        data={itemList}
        scriptKey={`category-${slug}-itemlist-jsonld`}
      />
    </>
  )
}
