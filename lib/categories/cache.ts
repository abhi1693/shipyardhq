import prisma from "@/lib/prisma"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  buildPublicDiscoveryProductWhere,
  buildPublicDiscoverySqlFilter,
} from "@/lib/products/public-discovery"

type DirectoryCategory = {
  slug: string
  name: string
  icon: string
  description: string
  count: number
}

export async function getCategoriesPagePayload() {
  "use cache"
  applyCache(
    [TAGS.categoryDirectory, TAGS.categories, TAGS.products],
    DEFAULT_TTL.slow,
  )

  const [categories, totalProducts] = await Promise.all([
    prisma.$queryRaw<DirectoryCategory[]>`
      WITH published AS (
        SELECT p.id, p."categoryId" FROM "Product" p
        WHERE p.status = 'published' ${buildPublicDiscoverySqlFilter("p")}
      ), memberships AS (
        SELECT id AS "productId", "categoryId" FROM published
        UNION
        SELECT pc."productId", pc."categoryId" FROM "ProductCategory" pc
        JOIN published p ON p.id = pc."productId"
      )
      SELECT c.slug, c.name, c.icon, c.description, COUNT(m."productId")::int AS count
      FROM "Category" c LEFT JOIN memberships m ON m."categoryId" = c.id
      GROUP BY c.id ORDER BY c.name
    `,
    prisma.product.count({ where: buildPublicDiscoveryProductWhere() }),
  ])
  return { categories, totalProducts }
}
