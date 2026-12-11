import type { Prisma } from "@/lib/vendor/prisma/client"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"

export function publicMakerWhere(
  query: string,
  products = buildPublicDiscoveryProductWhere(),
): Prisma.UserWhereInput {
  return {
    products: { some: products },
    AND: query
      ? query.split(" ").map((word) => {
          const contains = word.replace(/[\\%_]/g, "\\$&")
          return {
            OR: [
              { firstName: { contains, mode: "insensitive" } },
              { lastName: { contains, mode: "insensitive" } },
            ],
          }
        })
      : undefined,
  }
}
