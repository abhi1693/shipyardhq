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

// Selected IDs resolve independently of the current search page.
export async function listingChoices(
  {
    kind,
    ids,
    q,
    cursor,
  }: {
    kind: "categoryIds" | "alternativeIds"
    ids: string[]
    q: string
    cursor: string
  },
  db: Pick<typeof prisma, "category" | "alternativeProduct"> = prisma,
) {
  const size = 25
  const page = ids.length
    ? { take: ids.length }
    : {
        take: size + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      }
  const contains = {
    contains: q.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive" as const,
  }
  const orderBy = [{ name: "asc" as const }, { id: "asc" as const }]
  const items =
    kind === "categoryIds"
      ? await db.category.findMany({
          ...page,
          orderBy,
          where: ids.length ? { id: { in: ids } } : q ? { name: contains } : {},
          select: { id: true, name: true, icon: true },
        })
      : await db.alternativeProduct.findMany({
          ...page,
          orderBy,
          where: ids.length
            ? { id: { in: ids } }
            : q
              ? { OR: [{ name: contains }, { websiteUrl: contains }] }
              : {},
          select: { id: true, name: true, websiteUrl: true },
        })
  return {
    items: items.slice(0, size),
    next: items.length > size ? items[size - 1].id : null,
  }
}
