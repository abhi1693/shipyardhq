"use server"

import { auth } from "@clerk/nextjs/server"

import prisma from "@/lib/prisma"
import { summarizeDraft } from "@/lib/productWizard/draft"
import { getProductTrafficSummary } from "@/lib/server/analytics/productTrafficSummary"
import { requireSyncedMember } from "@/lib/server/syncUserFromClerk"

async function overviewTraffic(userId: string) {
  const [summary, clicks] = await Promise.all([
    getProductTrafficSummary({ userId }),
    prisma.productAnalytics.aggregate({
      where: { product: { userId } },
      _sum: { websiteClicks: true },
    }),
  ])
  return { ...summary, clicks: clicks._sum.websiteClicks ?? 0 }
}

export async function getMemberTrafficOverview() {
  const { userId: clerkId } = await auth.protect()
  const user = await requireSyncedMember(clerkId)
  const where = { userId: user.id }
  const [count, latest] = await Promise.all([
    prisma.product.count({ where }),
    prisma.productDraft.findFirst({
      where: { ...where, mode: "member" },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: { id: true, currentStep: true, payload: true },
    }),
  ])
  const draft = latest && {
    id: latest.id,
    ...summarizeDraft(latest.payload, latest.currentStep),
  }
  const select = {
    id: true,
    slug: true,
    name: true,
    logo: true,
    status: true,
    launches: {
      where: { state: "scheduled" },
      select: { launchDate: true },
      take: 1,
    },
    updatedAt: true,
  } as const
  // Only a single-listing dashboard displays the gallery and discovery details.
  const single =
    count === 1
      ? await prisma.product.findFirst({
          where,
          select: {
            ...select,
            tagline: true,
            websiteUrl: true,
            publishedAt: true,
            bannerImage: true,
            keywords: true,
            category: { select: { name: true, slug: true } },
            verification: { select: { isVerified: true } },
            ProductMedia: {
              orderBy: [{ createdAt: "asc" }, { id: "asc" }],
              take: 1,
              select: { imageUrl: true },
            },
          },
        })
      : null
  const showTraffic = count > 1 || single?.status === "published"
  const [products, traffic] = await Promise.all([
    count > 1
      ? prisma.product.findMany({
          where,
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          take: 4,
          select,
        })
      : [],
    showTraffic
      ? overviewTraffic(user.id).catch((error) => {
          console.error("Failed to load workspace traffic", error)
          return null
        })
      : null,
  ])
  return {
    firstName: user.firstName,
    count,
    single,
    products,
    draft,
    traffic,
    trafficUnavailable: showTraffic && !traffic,
  }
}
