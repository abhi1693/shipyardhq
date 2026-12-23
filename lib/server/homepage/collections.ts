import prisma from "@/lib/prisma"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import { pricingModelPath, productTypePath } from "@/lib/routes"
import type { Prisma } from "@/lib/vendor/prisma/client"

export async function getDiscoveryCollections(excluded: string[]) {
  "use cache"
  applyCache([TAGS.homepage, TAGS.products, TAGS.categories], DEFAULT_TTL.fast)
  const read = (filter: Prisma.ProductWhereInput, take: number) =>
    prisma.product.findMany({
      where: buildPublicDiscoveryProductWhere({
        ...filter,
        slug: { notIn: excluded },
      }),
      orderBy: [
        { publishedAt: { sort: "desc", nulls: "last" } },
        { id: "asc" },
      ],
      take,
      select: {
        name: true,
        slug: true,
        logo: true,
        tagline: true,
        category: { select: { name: true } },
      },
    })
  // A free product can also belong to either type. Fetch enough to fill both rows.
  const [free, extensions, mobile] = await Promise.all([
    read({ pricingModel: "free" }, 3),
    read({ type: "browser_extension" }, 7),
    read({ type: "mobile_app" }, 7),
  ])
  const shown = new Set(free.map((product) => product.slug))
  const byType = (products: typeof free) =>
    products.filter((product) => !shown.has(product.slug)).slice(0, 4)
  return [
    {
      title: "Free tools",
      href: pricingModelPath("free"),
      products: free,
      featured: true,
    },
    {
      title: "Browser extensions",
      href: productTypePath("browser-extension"),
      products: byType(extensions),
    },
    {
      title: "Mobile apps",
      href: productTypePath("mobile-app"),
      products: byType(mobile),
    },
  ].filter((group) => group.products.length)
}

export async function getTaskCategories(slugs: string[]) {
  "use cache"
  applyCache([TAGS.homepage, TAGS.products, TAGS.categories], DEFAULT_TTL.fast)
  return prisma.category.findMany({
    where: {
      slug: { in: slugs },
      products: { some: buildPublicDiscoveryProductWhere() },
    },
    select: { slug: true, name: true },
  })
}
