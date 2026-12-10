import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { getPlatformMetaByValue } from "@/lib/platforms/config"
import { pricingModelSlugFromValue } from "@/lib/pricing/models"
import { productTypeSlugFromValue } from "@/lib/product-types/models"
import { buildPublicDiscoverySqlFilter } from "@/lib/products/public-discovery"
import prisma from "@/lib/prisma"
import {
  Prisma,
  type PricingModel,
  type ProductType,
  type Platform,
} from "@/lib/vendor/prisma/client"
import {
  alternativeCategoryPath,
  categoryPlatformPath,
  categoryPricingPath,
  categoryProductTypePath,
  editorPickCategoryPath,
  usecaseCategoryPath,
  usecasePlatformPath,
  usecasePricingPath,
  verifiedCategoryPath,
} from "@/lib/routes"

type DirectoryRow = { owner: string } & (
  | { kind: "category-platform" | "usecase-platform"; facet: Platform }
  | { kind: "category-pricing" | "usecase-pricing"; facet: PricingModel }
  | { kind: "category-type"; facet: ProductType }
  | {
      kind:
        | "alternative-category"
        | "usecase-category"
        | "verified"
        | "editor-picks"
      facet: string
    }
)

// Build intersections from published products. Generating every possible combination
// would also advertise directories that have no results.
const directories = Prisma.sql`
  WITH published AS (
    SELECT p.id, p."categoryId", p.platforms, p."pricingModel", p.type
    FROM "Product" p WHERE p.status = 'published' ${buildPublicDiscoverySqlFilter("p")}
  ), memberships AS (
    SELECT id AS "productId", "categoryId" FROM published
    UNION
    SELECT pc."productId", pc."categoryId" FROM "ProductCategory" pc JOIN published p ON p.id = pc."productId"
  ), category_facets AS (
    SELECT DISTINCT m."categoryId", f.kind, f.facet
    FROM memberships m JOIN published p ON p.id = m."productId"
    CROSS JOIN LATERAL (
      SELECT 'platform' AS kind, unnest(p.platforms)::text AS facet
      UNION ALL SELECT 'pricing', p."pricingModel"::text
      UNION ALL SELECT 'type', p.type::text
    ) f
  ), directories AS (
    SELECT 'category-' || f.kind AS kind, c.slug AS owner, f.facet
    FROM category_facets f JOIN "Category" c ON c.id = f."categoryId"
    UNION ALL
    SELECT DISTINCT 'usecase-' || f.kind, u.slug, f.facet
    FROM category_facets f JOIN "UseCaseCategory" uc USING ("categoryId")
    JOIN "UseCase" u ON u.id = uc."useCaseId" WHERE f.kind IN ('platform', 'pricing')
    UNION ALL
    SELECT 'usecase-category', u.slug, c.slug
    FROM "UseCaseCategory" uc JOIN "UseCase" u ON u.id = uc."useCaseId"
    JOIN "Category" c ON c.id = uc."categoryId"
    WHERE EXISTS (SELECT 1 FROM "ProductCategory" pc JOIN published p ON p.id = pc."productId" WHERE pc."categoryId" = c.id)
    UNION ALL
    SELECT DISTINCT 'alternative-category', a.slug, c.slug FROM memberships m
    JOIN "_ProductAlternativeProducts" pa ON pa."B" = m."productId"
    JOIN "AlternativeProduct" a ON a.id = pa."A" JOIN "Category" c ON c.id = m."categoryId"
    UNION ALL
    SELECT DISTINCT 'verified', c.slug, '' FROM memberships m JOIN "Category" c ON c.id = m."categoryId"
    JOIN "ProductVerification" v ON v."productId" = m."productId" WHERE v."isVerified"
    UNION ALL
    SELECT DISTINCT 'editor-picks', c.slug, '' FROM memberships m JOIN "Category" c ON c.id = m."categoryId"
    JOIN "ProductBadge" b ON b."productId" = m."productId"
    WHERE b.badge = 'editor-pick' AND (b."expiresAt" IS NULL OR b."expiresAt" > CURRENT_TIMESTAMP)
  )
`

const cacheTags = [
  TAGS.products,
  TAGS.categories,
  TAGS.useCases,
  TAGS.alternativeProducts,
  TAGS.badges,
]

export async function getDirectorySitemapCount() {
  "use cache"
  applyCache(cacheTags, DEFAULT_TTL.slow)
  const [row] = await prisma.$queryRaw<
    { total: bigint }[]
  >`${directories} SELECT COUNT(*) AS total FROM directories`
  return Number(row.total)
}

export async function getDirectorySitemapPaths(offset: number, limit: number) {
  "use cache"
  applyCache(cacheTags, DEFAULT_TTL.slow)
  const rows = await prisma.$queryRaw<DirectoryRow[]>`
    ${directories} SELECT kind, owner, facet FROM directories
    ORDER BY kind, owner, facet LIMIT ${limit} OFFSET ${offset}
  `
  const paths: string[] = []
  for (const row of rows) {
    switch (row.kind) {
      case "category-platform":
      case "usecase-platform": {
        const platform = getPlatformMetaByValue(row.facet)
        const path =
          row.kind === "category-platform"
            ? categoryPlatformPath
            : usecasePlatformPath
        if (platform) paths.push(path(row.owner, platform.slug))
        break
      }
      case "category-pricing":
      case "usecase-pricing": {
        const pricing = pricingModelSlugFromValue(row.facet)
        const path =
          row.kind === "category-pricing"
            ? categoryPricingPath
            : usecasePricingPath
        if (pricing) paths.push(path(row.owner, pricing))
        break
      }
      case "category-type": {
        const type = productTypeSlugFromValue(row.facet)
        if (type) paths.push(categoryProductTypePath(row.owner, type))
        break
      }
      case "usecase-category":
        paths.push(usecaseCategoryPath(row.owner, row.facet))
        break
      case "alternative-category":
        paths.push(alternativeCategoryPath(row.owner, row.facet))
        break
      case "verified":
        paths.push(verifiedCategoryPath(row.owner))
        break
      case "editor-picks":
        paths.push(editorPickCategoryPath(row.owner))
        break
    }
  }
  return paths
}
