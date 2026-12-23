import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import prisma from "@/lib/prisma"
import {
  ANALYTICS_REPORTING_WINDOW_DAYS,
  ANALYTICS_REPORTING_WINDOW_LABEL,
} from "@/lib/analytics/reportingWindow"
import { getCategoryStaticParams } from "@/lib/categories/page-cache"
import { getTrendingCategoryProductSnapshot } from "@/lib/server/analytics/productInterest"
import { browseFilterGroups } from "@/lib/browse/filters"
import { BrowseToolbar } from "@/components/templates/public/browse/BrowseToolbar"
import { BrowseSearch } from "@/components/templates/public/browse/BrowseSearch"
import { BrowseProductRows } from "@/components/templates/public/browse/BrowseProductRows"
import {
  getProductSlicePayload,
  parsePseoSearchParams,
  type PseoSearchParams,
} from "@/lib/pseo/product-slices"
import { buildMetaDescription, buildPageMetadata } from "@/lib/metadata"
import { CATEGORIES_PATH, HOME_PATH, categoryPath } from "@/lib/routes"
import { buildProductListItem } from "@/lib/seo/product-list"
import { CategoryIcon } from "@/components/molecules/CategoryIcons"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { TaxonomyDetailPage } from "@/components/templates/public/common/TaxonomyDetailPage"
import { TaxonomyDetailSkeleton } from "@/components/templates/public/common/TaxonomyDetailSkeleton"
import { pluralize } from "@/lib/pluralize"

interface CategoryTrendsPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<PseoSearchParams>
}

export const generateStaticParams = getCategoryStaticParams

const buildTrendingCategoryDescription = (
  categoryName: string,
  categoryDescription?: string | null,
) => {
  const fallback = `Track trending ${categoryName.toLowerCase()} tools on Shipyard over the last ${ANALYTICS_REPORTING_WINDOW_DAYS} days. Browse launched apps, SaaS products, APIs, and startup projects gaining momentum.`
  const baseDescription = categoryDescription?.trim()

  return (
    buildMetaDescription(
      baseDescription ? `${baseDescription} ${fallback}` : fallback,
      fallback,
    ) ?? fallback
  )
}

export async function generateMetadata(
  props: CategoryTrendsPageProps,
): Promise<Metadata> {
  const { slug } = await props.params
  await connection()
  const category = await prisma.category.findUnique({
    where: { slug },
    select: { name: true, description: true, slug: true },
  })

  if (!category) notFound()

  const canonical = `/trends/categories/${category.slug}`
  const title = `Trending tools in ${category.name}`
  const description = buildTrendingCategoryDescription(
    category.name,
    category.description,
  )
  return buildPageMetadata({
    title,
    section: "Trends",
    description,
    canonical,
  })
}

export default function TrendingToolsInCategoryPage(
  props: CategoryTrendsPageProps,
) {
  return (
    <Suspense fallback={<TaxonomyDetailSkeleton />}>
      <TrendingToolsInCategoryPageContent {...props} />
    </Suspense>
  )
}

async function TrendingToolsInCategoryPageContent({
  params,
  searchParams,
}: CategoryTrendsPageProps) {
  const { slug } = await params
  await connection()
  const category = await prisma.category.findUnique({
    where: { slug },
    select: { name: true, slug: true, icon: true, description: true },
  })

  if (!category) notFound()

  const trendsSnapshot = await getTrendingCategoryProductSnapshot({
    categorySlug: category.slug,
    days: ANALYTICS_REPORTING_WINDOW_DAYS,
    limit: 60,
  })
  const ids = trendsSnapshot.productIds

  const path = `/trends/categories/${category.slug}`
  const breadcrumbs = [
    { name: "Home", path: HOME_PATH },
    { name: "Categories", path: CATEGORIES_PATH },
    { name: category.name, path: categoryPath(category.slug) },
    { name: "Trending", path },
  ]

  const raw = await searchParams
  const parsed = parsePseoSearchParams(raw)
  const requestedSort = Array.isArray(raw.sort) ? raw.sort[0] : raw.sort
  const sort =
    requestedSort === "az" || requestedSort === "new" ? requestedSort : "views"
  // This route ranks the full snapshot by measured views, including when a facet is selected.
  const result = await getProductSlicePayload({
    filters: { categorySlug: category.slug, productIds: ids },
    parsed: { ...parsed, sort: sort === "az" ? "az" : "new", page: 1 },
    pageSize: 60,
  })
  const rank = new Map(ids.map((id, i) => [id, i]))
  const items =
    sort === "views"
      ? [...result.products].sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)
      : result.products
  const groups = browseFilterGroups([]).filter(
    (group) => group.name !== "category",
  )
  const canReset =
    sort !== "views" ||
    parsed.verified ||
    parsed.query ||
    parsed.minPrice != null ||
    parsed.maxPrice != null ||
    groups.some(({ name }) => parsed[name])

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://shipyardhq.dev"
  ).replace(/\/$/, "")
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Trending tools in ${category.name}`,
    description: `Browse ${items.length} trending ${pluralize(items.length, "tool")} in ${category.name}.`,
    itemListOrder:
      sort === "az"
        ? "https://schema.org/ItemListOrderAscending"
        : "https://schema.org/ItemListOrderDescending",
    itemListElement: items.slice(0, 20).map((product, index) =>
      buildProductListItem({
        product,
        position: index + 1,
        siteUrl: baseUrl,
        categoryName: category.name,
      }),
    ),
  }
  const structuredData = (
    <>
      <CoreStructuredData
        scriptKeyPrefix={`trends-category-${category.slug}`}
        webPage={{ path, name: `Trending tools in ${category.name}` }}
        breadcrumbs={{ items: breadcrumbs }}
      />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
      />
    </>
  )

  return (
    <TaxonomyDetailPage
      carbonPathname={path}
      title={`Trending tools in ${category.name}`}
      description={`Products with the most views in ${category.name} over the ${ANALYTICS_REPORTING_WINDOW_LABEL.toLowerCase()}.`}
      icon={<CategoryIcon icon={category.icon} size={25} />}
      search={
        <BrowseSearch query={parsed.query} visibleResults={items.length} />
      }
      filters={
        <BrowseToolbar
          pathname={path}
          defaultSort="views"
          filters={{ ...parsed, sort }}
          groups={groups}
          total={items.length}
          verification={parsed.verified}
        />
      }
      resetHref={canReset ? path : undefined}
      total={items.length}
      feed={
        items.length ? (
          <BrowseProductRows
            products={items}
            priority={result.priority}
            searchActive={Boolean(parsed.query)}
          />
        ) : (
          <div className="browse-empty">
            <h2>{canReset ? "No matching products" : "No trend data yet"}</h2>
          </div>
        )
      }
      feedTestId="trending-category-feed-section"
      structuredData={structuredData}
    />
  )
}
