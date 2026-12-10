import {
  directoryPath,
  directoryPageNumber,
  type DirectoryPageSearch,
} from "@/lib/directory-url"
import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import { notFound } from "next/navigation"

import { CategoryIcon } from "@/components/molecules/CategoryIcons"
import { getCategoryDetailPayload } from "@/lib/categories/page-cache"
import { CategoryFeedClient } from "@/components/templates/public/categories/detail/CategoryFeedClient"
import { TaxonomyDetailPage } from "@/components/templates/public/common/TaxonomyDetailPage"
import { TaxonomyTrafficStatsSidebar } from "@/components/templates/public/common/TaxonomyTrafficStatsSidebar"
import { getTaxonomySponsorProducts } from "@/components/templates/public/common/taxonomy-sponsors"
import { resolveTaxonomyReferenceDateIso } from "@/components/templates/public/common/TaxonomyProductRows"
import {
  categoryPath,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
} from "@/lib/routes"

interface CategoryPageProps {
  params: Promise<{ slug: string }>
  searchParams: DirectoryPageSearch
}

function categoryDescription(name: string, description?: string | null) {
  const categoryDescription = description?.trim()
  if (categoryDescription) {
    return `${categoryDescription} Browse launch-ready apps, SaaS tools, APIs, and startup products from makers shipping in this category.`
  }

  return `Discover the newest ${name.toLowerCase()} products from makers shipping practical tools, launch experiments, and production-ready software.`
}

export async function CategoryDetailPageContent({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params
  const page = directoryPageNumber((await searchParams).page)
  const path = directoryPath(categoryPath(slug), { page })
  const [data, taxonomySponsors] = await Promise.all([
    getCategoryDetailPayload(slug, page),
    getTaxonomySponsorProducts(),
  ])

  if (!data || (page > 1 && !data.productsPage.products.length)) {
    notFound()
  }

  const { category, productsPage, metrics } = data
  const initialPage = productsPage.nextPage ?? productsPage.page + 1
  const categorySlug = category.slug ?? slug
  const referenceDateIso = resolveTaxonomyReferenceDateIso(
    productsPage.products,
  )

  return (
    <TaxonomyDetailPage
      carbonPathname={`/categories/${categorySlug}`}
      title={category.name}
      description={categoryDescription(category.name, category.description)}
      icon={
        <CategoryIcon
          icon={category.icon}
          size={40}
          className="text-[#c0ff00]"
        />
      }
      primaryCta={{
        href: MEMBER_PRODUCTS_ADD_PATH,
        label: "Launch in this category",
      }}
      secondaryCta={{
        href: PRICING_PATH,
        label: "Explore promotion tiers",
      }}
      tertiaryCta={{
        href: `/trends/categories/${encodeURIComponent(categorySlug)}`,
        label: "Trending this week",
      }}
      stats={[
        { label: "Total Products", value: metrics.totalProducts },
        {
          label: "Featured",
          value: metrics.totalFeatured + metrics.totalPriority,
        },
      ]}
      feed={
        <>
          <CategoryFeedClient
            key={path}
            slug={categorySlug}
            initialProducts={productsPage.products}
            initialPage={initialPage}
            pageSize={productsPage.pageSize}
            referenceDateIso={referenceDateIso}
            initialHasMore={productsPage.hasMore}
          />
          <DirectoryPagination
            path={path}
            page={page}
            hasMore={productsPage.hasMore}
          />
        </>
      }
      feedTestId="category-feed-section"
      sponsorProducts={taxonomySponsors}
      trafficStats={<TaxonomyTrafficStatsSidebar />}
    />
  )
}
