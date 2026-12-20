import prisma from "@/lib/prisma"
import type { BlogPost, Prisma } from "@/lib/vendor/prisma/client"
import {
  articleSchema,
  publicationIssue,
  unsafe,
  sameTopic,
  substantialRewrite,
} from "./policy"

import { randomUUID } from "node:crypto"
import {
  CommerceError,
  consume,
  lockProduct,
  paidUse,
  type Tx,
} from "@/lib/server/commerce/ledger"
import { DAY } from "@/lib/commerce/catalog"

export function eligible(userId: string): Prisma.ProductWhereInput {
  return { userId, status: "published", user: { status: "active" } }
}

// Existing editorial records remain accessible. A reversed purchase cannot
// create, publish or continue a job even if a worker held an earlier lease.
export function funded(): Prisma.BlogPostWhereInput {
  return { OR: [{ commerceUseId: null }, { commerceUse: paidUse() }] }
}

export function nextArticleAt(createdAt: Date) {
  return new Date(createdAt.getTime() + 7 * DAY)
}
export async function startBlog(userId: string, id: string, topic: string) {
  return prisma.$transaction(async (tx) => {
    await lockProduct(tx, id, userId)
    const product = await tx.product.findFirstOrThrow({
      where: { id, ...eligible(userId) },
      select: {
        name: true,
        blogPosts: {
          where: funded(),
          orderBy: { createdAt: "desc" },
          select: { topic: true, createdAt: true },
        },
      },
    })
    const last = product.blogPosts[0]
    if (last && nextArticleAt(last.createdAt) > new Date())
      throw new CommerceError(
        "You can start one article per product every seven days.",
      )
    if (product.blogPosts.some((p) => sameTopic(topic, p.topic)))
      throw new CommerceError(
        "This topic is very close to an existing article. Choose a different decision, result or lesson.",
      )
    const [use] = await consume(tx, userId, id, "article", [
      "article/" + randomUUID(),
    ])
    return tx.blogPost.create({
      data: {
        authorId: userId,
        productId: id,
        topic,
        answers: [],
        commerceUseId: use.id,
        byline: unsafe(product.name) ? "Product team" : product.name,
      },
      select: { id: true },
    })
  })
}
export const live = {
  ...funded(),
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
  db: Pick<Tx, "blogPost"> = prisma,
) {
  const { count } = await db.blogPost.updateMany({
    where: {
      ...funded(),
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
  return prisma.$transaction(async (tx) => {
    await lockProduct(tx, post.productId, post.authorId)
    const now = new Date()
    const others = await tx.blogPost.findMany({
      where: { ...live, productId: post.productId, id: { not: post.id } },
      select: { publishedAt: true, published: true },
      orderBy: { publishedAt: "desc" },
    })
    const previous = others[0]?.publishedAt
    if (!post.publishedAt && previous && nextArticleAt(previous) > now) {
      await advance(
        post,
        {
          stage: "editing",
          feedback:
            "One publication per product every seven days. Submit again after " +
            nextArticleAt(previous).toUTCString() +
            ".",
        },
        tx,
      )
      return false
    }
    for (const other of others) {
      const existing = articleSchema.safeParse(other.published).data
      if (
        existing &&
        (sameTopic(existing.title, article.title) ||
          !substantialRewrite(existing.body, article.body))
      ) {
        await advance(
          post,
          {
            stage: "editing",
            feedback:
              "This overlaps a published article. Cover a different decision with new evidence.",
          },
          tx,
        )
        return false
      }
    }
    return advance(
      post,
      {
        stage: "approved",
        published: article,
        publishedAt: post.publishedAt ?? now,
        revisedAt: now,
        reviewerId,
      },
      tx,
    )
  })
}
