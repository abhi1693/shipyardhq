import "server-only"

import prisma from "@/lib/prisma"
import { Prisma } from "@/lib/vendor/prisma/client"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import {
  buildCatalogQueryCacheKey,
  cacheCatalogQuery,
} from "@/lib/server/catalog-query-cache"

export async function getCategories(args: Prisma.CategoryFindManyArgs = {}) {
  try {
    return await cacheCatalogQuery({
      key: buildCatalogQueryCacheKey("categories", args),
      ttlSeconds: DEFAULT_TTL.slowest,
      loader: () =>
        prisma.category.findMany({
          orderBy: { createdAt: "desc" },
          ...args,
        }),
    })
  } catch (error) {
    console.error("Error fetching categories:", error)
    throw new Error("Failed to fetch categories")
  }
}

export async function getCategoryDirectoryEntries() {
  "use cache"
  applyCache([TAGS.categories], DEFAULT_TTL.slow)
  return getCategories({
    select: { name: true, slug: true, icon: true },
    orderBy: { name: "asc" },
  })
}

export async function getAlternativeProducts(
  args: Prisma.AlternativeProductFindManyArgs = {},
) {
  try {
    const query: Prisma.AlternativeProductFindManyArgs = {
      orderBy: { createdAt: "desc" },
      ...(args.include || args.select
        ? {}
        : {
            include: {
              categories: true,
              _count: {
                select: { products: true },
              },
            },
          }),
      ...args,
    }

    return await prisma.alternativeProduct.findMany(query)
  } catch (error) {
    console.error("Error fetching alternative products:", error)
    throw new Error("Failed to fetch alternative products")
  }
}

/** Only public choices are cached. Private draft and owner data stay request scoped. */
export async function getProductWizardChoices() {
  "use cache"
  applyCache([TAGS.categories, TAGS.alternativeProducts], DEFAULT_TTL.slow)
  const [categories, alternatives] = await Promise.all([
    prisma.category.findMany({
      select: { id: true, name: true, icon: true },
      orderBy: { name: "asc" },
    }),
    prisma.alternativeProduct.findMany({
      select: { id: true, name: true, slug: true, websiteUrl: true },
      orderBy: { name: "asc" },
    }),
  ])
  return { categories, alternatives }
}
