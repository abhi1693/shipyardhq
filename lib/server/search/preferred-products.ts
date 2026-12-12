import { DEFAULT_APP_BASE_URL } from "@/lib/app-url"
import prisma from "@/lib/prisma"
import {
  getProductTypeMeta,
  PRODUCT_TYPE_SLUGS,
} from "@/lib/product-types/models"
import {
  buildPriorityPlanFilter,
  getPriorityPlacementPlanIds,
} from "@/lib/products/priority-plans"
import {
  buildPublicDiscoveryProductWhere,
  productTagMatch,
} from "@/lib/products/public-discovery"
import { productPath } from "@/lib/routes"
import type { Prisma } from "@/lib/vendor/prisma/client"

export async function getPreferredDiscoveryProducts(
  urls: URL[],
  query: string,
) {
  const slugs = new Set<string>()
  for (const url of urls) {
    const slug = /^\/products\/([^/]+)\/?$/.exec(url.pathname)?.[1]
    if (slug && url.origin === DEFAULT_APP_BASE_URL) slugs.add(slug)
  }
  const matches: Prisma.ProductWhereInput[] = [{ slug: { in: [...slugs] } }]
  const phrase = query.trim()
  if (phrase.length >= 2 && phrase.length <= 120) {
    const literal = phrase.replace(/[\\%_]/g, "\\$&")
    matches.push(
      productTagMatch(phrase, phrase.length >= 3),
      { name: { contains: literal, mode: "insensitive" } },
      { tagline: { contains: literal, mode: "insensitive" } },
    )
    const typeName = phrase
      .toLowerCase()
      .replace(/^(?:(?:list|show|browse)\s+)?all\s+/, "")
      .replace(/[?.!]+$/, "")
    const type = PRODUCT_TYPE_SLUGS.map(getProductTypeMeta).find(
      (meta) =>
        meta &&
        [meta.label.toLowerCase(), meta.label.toLowerCase() + "s"].includes(
          typeName,
        ),
    )
    if (type) matches.push({ type: type.value })
  }
  return getActivePreferredProducts({ OR: matches })
}

export async function getActivePreferredProducts(
  matching?: Prisma.ProductWhereInput,
) {
  const planIds = await getPriorityPlacementPlanIds()
  if (!planIds.length) return []
  const grant = buildPriorityPlanFilter(planIds, new Date())
  const products = await prisma.product.findMany({
    where: buildPublicDiscoveryProductWhere(
      matching ? { AND: [grant, matching] } : grant,
    ),
    orderBy: { slug: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      tagline: true,
      type: true,
      pricingModel: true,
      platforms: true,
      keywords: true,
      startingPriceCents: true,
      currencyCode: true,
    },
  })
  return products.map(({ slug, ...listing }) => ({
    ...listing,
    url: new URL(productPath(slug), DEFAULT_APP_BASE_URL).href,
  }))
}

export type PreferredDiscoveryProduct = Awaited<
  ReturnType<typeof getActivePreferredProducts>
>[number]
