import prisma from "@/lib/prisma"
import type { BlogPost, Prisma } from "@/lib/vendor/prisma/client"
import { articleSchema, publicationIssue, unsafe } from "./policy"

export function eligible(
  userId: string,
  now = new Date(),
): Prisma.ProductWhereInput {
  return {
    userId,
    status: "published",
    user: { status: "active" },
    planGrants: { some: activeGrant(now) },
  }
}

function activeGrant(now: Date): Prisma.ProductPlanGrantWhereInput {
  return {
    status: "active",
    plan: { slug: { in: ["pro", "pro-recurring"] } },
    startsAt: { lte: now },
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  }
}

export function allowanceSelection(now: Date) {
  return {
    where: activeGrant(now),
    orderBy: { expiresAt: "asc" },
    select: { id: true, startsAt: true, plan: { select: { slug: true } } },
  } as const
}

export function remaining(product: {
  planGrants: { id: string; startsAt: Date; plan: { slug: string } }[]
  blogPosts: { allowance: string }[]
}) {
  const used = new Set(product.blogPosts.map((p) => p.allowance))
  return product.planGrants
    .map((grant) =>
      grant.plan.slug === "pro-recurring"
        ? grant.id + "/" + grant.startsAt.toISOString()
        : grant.id,
    )
    .filter((key) => !used.has(key))
}

export async function startBlog(userId: string, id: string, topic: string) {
  return prisma.$transaction(async (tx) => {
    const now = new Date()
    const product = await tx.product.findFirst({
      where: { id, ...eligible(userId, now) },
      select: {
        name: true,
        planGrants: allowanceSelection(now),
        blogPosts: { select: { allowance: true } },
      },
    })
    if (!product) return false
    const [allowance] = remaining(product)
    if (!allowance) return false
    const result = await tx.blogPost.createMany({
      data: [
        {
          allowance,
          authorId: userId,
          byline: unsafe(product.name) ? "Product team" : product.name,
          productId: id,
          topic,
          answers: [],
        },
      ],
      skipDuplicates: true,
    })
    return result.count === 1
  })
}
export const live = {
  publishedAt: { not: null },
  product: { status: "published", user: { status: "active" } },
} satisfies Prisma.BlogPostWhereInput
export const listing = {
  name: true,
  tagline: true,
  description: true,
  pricingModel: true,
  platforms: true,
  keywords: true,
  category: { select: { name: true } },
} as const

// Every transition consumes the version it inspected, including worker claims.
export async function advance(
  post: BlogPost,
  data: Prisma.BlogPostUpdateManyMutationInput,
) {
  const { count } = await prisma.blogPost.updateMany({
    where: {
      id: post.id,
      version: post.version,
      stage: post.stage,
      product: eligible(post.authorId),
    },
    data: {
      leaseUntil: null,
      feedback: null,
      ...data,
      version: { increment: 1 },
    },
  })
  return count === 1
}

export async function publish(post: BlogPost, reviewerId: string | null) {
  if (
    reviewerId === post.authorId ||
    post.stage !== (reviewerId ? "human" : "reviewing")
  )
    return false
  const article = articleSchema.parse(post.draft)
  if (publicationIssue(article)) return false
  const now = new Date()
  return advance(post, {
    stage: "approved",
    published: article,
    publishedAt: post.publishedAt ?? now,
    revisedAt: now,
    reviewerId,
  })
}
