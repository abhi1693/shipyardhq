import prisma from "@/lib/prisma"
import { userPath } from "@/lib/routes"
import { SEARCH_PREVIEW_LIMIT } from "@/lib/site-search"
import { buildPublicDiscoveryProductWhere } from "@/lib/products/public-discovery"
import { publicMakerWhere } from "@/lib/users/public-makers"

export async function getCatalogSearchMakers(text: string) {
  const query = text.trim().replace(/\s+/g, " ")
  if (!query || query.length > 80) return []
  const users = await prisma.user.findMany({
    where: publicMakerWhere(query),
    select: {
      id: true,
      firstName: true,
      lastName: true,
      _count: {
        select: { products: { where: buildPublicDiscoveryProductWhere() } },
      },
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }, { id: "asc" }],
    take: SEARCH_PREVIEW_LIMIT * 4,
  })
  return users.map(({ id, firstName, lastName, _count }) => ({
    path: userPath(id),
    title: [firstName, lastName].filter(Boolean).join(" ").trim(),
    description: `${_count.products} published ${_count.products === 1 ? "launch" : "launches"}`,
  }))
}
