import prisma from "@/lib/prisma"
import {
  buildPublicDiscoveryProductWhere,
  productTagMatch,
} from "@/lib/products/public-discovery"
import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import { productPath } from "@/lib/routes"

export async function getCatalogSearchProducts(
  text: string,
  tagsOnly: boolean,
) {
  if (!text || text.length > 120) return []
  const find = (prefix: boolean) => {
    const filters = [productTagMatch(text, prefix)]
    if (!tagsOnly) {
      const literal = text.replace(/[\\%_]/g, "\\$&")
      filters.push(
        {
          name: {
            mode: "insensitive",
            ...(prefix ? { startsWith: literal } : { equals: literal }),
          },
        },
        { slug: text.toLowerCase() },
      )
    }
    return prisma.product.findMany({
      where: buildPublicDiscoveryProductWhere({ OR: filters }),
      select: {
        id: true,
        slug: true,
        name: true,
        tagline: true,
        keywords: true,
        type: true,
      },
      orderBy: [{ publishedAt: "desc" }, { slug: "asc" }],
      take: 24,
    })
  }
  const exact = await find(false)
  const matches = exact.length || text.length < 3 ? exact : await find(true)
  return matches.map(({ slug, ...product }) => ({
    ...product,
    url: new URL(productPath(slug), DEFAULT_APP_BASE_URL).href,
  }))
}
