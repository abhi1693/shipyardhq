import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { safelyReadStaticParams } from "@/lib/staticParams"
import {
  getCategoriesWithCounts,
  getCategoryWithProducts,
} from "@/actions/public/categories/actions"
import { getFeaturedByCategorySlug } from "@/actions/public/products/featured"
import type { FeaturedProduct } from "@/types"

type CategoryPageResult = NonNullable<
  Awaited<ReturnType<typeof getCategoryWithProducts>>
>

type CategoryProductsPage = {
  products: CategoryPageResult["products"]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
  nextPage: number | null
}

type CategoryMetrics = {
  totalProducts: number
  totalFeatured: number
  latestLaunchName: string | null
  latestLaunchDate: string | null
}

export type CategoryDetailPayload = {
  category: CategoryPageResult["category"]
  productsPage: CategoryProductsPage
  featured: FeaturedProduct[]
  metrics: CategoryMetrics
}

const CATEGORY_DETAIL_INITIAL_PAGE_SIZE = 50
export function getCategoryDetailListing(slug: string, page = 1) {
  return getCategoryWithProducts(slug, page, CATEGORY_DETAIL_INITIAL_PAGE_SIZE)
}

const formatLatestLaunchDate = (value?: string) => {
  if (!value) return null
  const createdAt = new Date(value)
  if (Number.isNaN(createdAt.getTime())) return null

  return createdAt.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

const buildCategoryMetrics = (
  page: CategoryPageResult,
  featuredCount: number,
): CategoryMetrics => {
  const totalProducts = page.total
  const latestLaunch = page.products.at(0)
  const latestLaunchDate = formatLatestLaunchDate(latestLaunch?.createdAt)

  return {
    totalProducts,
    totalFeatured: featuredCount,
    latestLaunchName: latestLaunch?.name ?? null,
    latestLaunchDate,
  }
}

export async function getCategoryDetailPayload(
  slug: string,
  page = 1,
): Promise<CategoryDetailPayload | null> {
  "use cache"
  applyCache(
    [
      "category:detail:payload",
      TAGS.categoryDirectory,
      TAGS.categories,
      TAGS.category(slug),
      TAGS.products,
      TAGS.featured,
    ],
    DEFAULT_TTL.medium,
  )

  const [categoryData, featured] = await Promise.all([
    getCategoryWithProducts(slug, page, CATEGORY_DETAIL_INITIAL_PAGE_SIZE),
    getFeaturedByCategorySlug(slug, 7),
  ])

  if (!categoryData) {
    return null
  }

  const metrics = buildCategoryMetrics(categoryData, featured.length)

  return {
    category: categoryData.category,
    productsPage: {
      products: categoryData.products,
      total: categoryData.total,
      page: categoryData.page,
      pageSize: categoryData.pageSize,
      hasMore: categoryData.hasMore,
      nextPage: categoryData.nextPage,
    },
    featured,
    metrics,
  }
}

export async function getCategoryStaticParams() {
  "use cache"
  applyCache(["categories:static-params", TAGS.categories], DEFAULT_TTL.slowest)

  return safelyReadStaticParams("category pages", async () => {
    const categories = await getCategoriesWithCounts()
    return categories
      .filter(
        (category: (typeof categories)[number]) =>
          category.slug && category.count > 0,
      )
      .map((category: (typeof categories)[number]) => ({
        slug: category.slug,
      }))
  })
}
