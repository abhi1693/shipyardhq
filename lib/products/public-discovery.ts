import { Prisma } from "@/lib/vendor/prisma/client"

export function buildPublicDiscoveryProductWhere(
  where?: Prisma.ProductWhereInput | null,
): Prisma.ProductWhereInput {
  const andFilters: Prisma.ProductWhereInput[] = [{ status: "published" }]

  if (where && Object.keys(where).length > 0) {
    andFilters.push(where)
  }

  return { AND: andFilters }
}

export function buildPublicDiscoverySqlFilter(_alias: "p" = "p"): Prisma.Sql {
  void _alias
  return Prisma.sql``
}

export function productTagMatch(
  text: string,
  prefix = false,
): Prisma.ProductWhereInput {
  const keyword = text.toLowerCase()
  const slug = keyword.replace(/\s+/g, "-")
  const match = (value: string) =>
    prefix
      ? { startsWith: value.replace(/[\\%_]/g, "\\$&") }
      : { equals: value }
  return {
    keywordIndex: {
      some: {
        productStatus: "published",
        OR: [
          { keyword: match(keyword) },
          { slug: match(slug) },
          ...(prefix
            ? [{ slug: { contains: "-" + slug.replace(/[\\%_]/g, "\\$&") } }]
            : []),
        ],
      },
    },
  }
}
