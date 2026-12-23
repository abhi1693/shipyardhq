import { cache } from "react"
import { navigation } from "next/cache"
import { notFound } from "next/navigation"
import prisma from "@/lib/prisma"
import { live } from "./store"
import { articleSchema } from "./policy"

const select = {
  id: true,
  byline: true,
  published: true,
  publishedAt: true,
  revisedAt: true,
  product: { select: { slug: true } },
} as const
export const getArticle = cache(async (id: string) => {
  await navigation()
  const post = await prisma.blogPost.findFirst({
    where: { id, ...live },
    select,
  })
  if (!post) notFound()
  return { ...post, ...articleSchema.parse(post.published) }
})
export async function listArticles(limit?: number) {
  await navigation()
  const posts = await prisma.blogPost.findMany({
    where: live,
    take: limit,
    select,
    orderBy: { publishedAt: "desc" },
  })
  return posts.map((p) => ({ ...p, ...articleSchema.parse(p.published) }))
}
