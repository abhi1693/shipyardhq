import prisma from "@/lib/prisma"
import { runEditor } from "./router"
import { advance, eligible, listing, publish, funded } from "./store"
import {
  articleSchema,
  briefSchema,
  feedback,
  publicationIssue,
  substantialRewrite,
  unsafe,
} from "./policy"

export async function processBlog() {
  const now = new Date()
  const candidate = await prisma.blogPost.findFirst({
    where: {
      AND: [funded()],
      stage: { in: ["research", "drafting", "reviewing"] },
      OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }],
    },
    orderBy: { requestedAt: "asc" },
    include: { product: { select: listing } },
  })
  if (!candidate) return
  const { product, ...post } = candidate
  const claim = await prisma.blogPost.updateMany({
    where: { ...funded(), id: post.id, version: post.version },
    data: {
      leaseUntil: new Date(Date.now() + 300000),
      version: { increment: 1 },
    },
  })
  if (!claim.count) return
  post.version++
  if (
    !(await prisma.product.findFirst({
      where: { id: post.productId, ...eligible(post.authorId) },
      select: { id: true },
    }))
  ) {
    await prisma.blogPost.updateMany({
      where: { ...funded(), id: post.id, version: post.version },
      data: { leaseUntil: new Date(Date.now() + 3600000) },
    })
    return
  }
  // Only send public listing fields. Drop suspect text before sending it to the editor.
  const clean = (s: string) => (unsafe(s) ? "" : s.slice(0, 4000))
  const context = {
    product: {
      ...product,
      name: clean(post.byline),
      description: clean(product.description),
      tagline: clean(product.tagline),
      keywords: product.keywords.slice(0, 20).map(clean),
    },
    topic: post.topic,
  }
  try {
    const brief =
      post.stage === "research"
        ? await runEditor("research", context)
        : briefSchema.parse(post.brief)
    if (
      new Set(brief.sources.map((s) => new URL(s.url).hostname)).size < 2 ||
      new Set(brief.questions).size !== brief.questions.length
    )
      throw Error("Invalid research brief")
    if (post.stage === "research") {
      await advance(post, { stage: "interview", brief })
      return
    }
    const packet = {
      ...context,
      brief,
      answers: post.answers,
    }
    if (post.stage === "drafting") {
      const draft = await runEditor("drafting", packet)
      await advance(post, {
        stage: "editing",
        draft,
        original: draft.body,
        feedback: publicationIssue(draft),
      })
      return
    }
    const article = articleSchema.parse(post.draft)
    const issue = publicationIssue(article)
    if (issue) {
      await advance(post, { stage: "editing", feedback: issue })
      return
    }
    if (substantialRewrite(post.original, article.body)) {
      await advance(post, {
        stage: "human",
        feedback: "Substantial changes require independent human review.",
      })
      return
    }
    const verdict = await runEditor("reviewing", { ...packet, article })
    if (verdict.decision === "approve" && verdict.reason === "clear") {
      await publish(post, null)
      return
    }
    if (
      verdict.decision === "revise" &&
      verdict.reason !== "clear" &&
      verdict.reason !== "uncertain"
    ) {
      await advance(post, {
        stage: "editing",
        feedback: feedback[verdict.reason],
      })
      return
    }
  } catch {
    // No raw prompts, personal answers or provider errors in logs or UI.
    if (post.stage !== "reviewing") {
      await advance(post, {
        stage: "interview",
        feedback: "The editor could not complete this step. Please retry.",
      })
      return
    }
  }
  await advance(post, {
    stage: "human",
    feedback: "Awaiting independent human review.",
  })
}

export function startBlogWorker() {
  let running: Promise<void> | undefined
  const timer = setInterval(() => {
    if (!running)
      running = processBlog()
        .catch(() => console.error("[blog] Worker unavailable"))
        .finally(() => {
          running = undefined
        })
  }, 5000)
  timer.unref()
  return async () => {
    clearInterval(timer)
    await running
  }
}
