import prisma from "@/lib/prisma"

export function getMemberUpgradeProduct(slug: string, userId: string) {
  const now = new Date()
  return prisma.product.findUnique({
    where: { slug, userId },
    select: {
      id: true,
      slug: true,
      name: true,
      status: true,
      logo: true,
      tagline: true,
      category: { select: { name: true, slug: true } },
      categories: {
        select: { category: { select: { name: true, slug: true } } },
      },
      keywords: true,
      planGrants: {
        where: {
          status: "active",
          startsAt: { lte: now },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: {
          id: true,
          source: true,
          startsAt: true,
          expiresAt: true,
          createdAt: true,
          externalSubscriptionId: true,
          plan: {
            select: {
              id: true,
              name: true,
              slug: true,
              type: true,
              price: true,
              isDefault: true,
              boostForDays: true,
            },
          },
        },
      },
    },
  })
}
