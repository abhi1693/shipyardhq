"use server"
import { revalidatePath } from "next/cache"
import { blogMember } from "@/lib/blog/access"
import { advance, eligible, publish, startBlog, funded } from "@/lib/blog/store"
import {
  articleSchema,
  briefSchema,
  publicationIssue,
  textField,
  feedback,
} from "@/lib/blog/policy"
import prisma from "@/lib/prisma"
import { CommerceError } from "@/lib/server/commerce/ledger"

export async function editBlog(_: string, form: FormData) {
  const member = await blogMember()
  const action = form.get("action")
  const id = String(form.get("id"))
  const version = Number(form.get("version"))
  const requestedAt = new Date()
  const invalid =
    "Use plain text without URLs, markup or AI instructions. Check all required fields."
  const stale = "Access or article changed. Reload to see the current version."
  if (action === "start") {
    const topic = textField(180).safeParse(form.get("topic"))
    if (!topic.success) return invalid
    try {
      await startBlog(member.id, id, topic.data)
    } catch (error) {
      if (error instanceof CommerceError) return error.message
      throw error
    }
  } else {
    const human = action === "approve" || action === "return"
    if (human && !member.reviewer) return stale
    const post = await prisma.blogPost.findFirst({
      where: {
        ...funded(),
        id,
        version,
        ...(human
          ? { stage: "human", authorId: { not: member.id } }
          : { authorId: member.id, product: eligible(member.id) }),
      },
    })
    if (!post) return stale
    let ok = false
    if (human) {
      const reason = String(form.get("reason"))
      if (action === "approve") ok = await publish(post, member.id)
      else if (Object.hasOwn(feedback, reason))
        ok = await advance(post, {
          stage: "editing",
          feedback: feedback[reason as keyof typeof feedback],
        })
    } else if (post.stage === "interview") {
      if (post.feedback && Date.now() - post.requestedAt.getTime() < 30000)
        return "Wait 30 seconds between editor requests."
      if (!post.brief && action === "retry")
        ok = await advance(post, { stage: "research", requestedAt })
      if (post.brief && action === "draft") {
        const answers = briefSchema
          .parse(post.brief)
          .questions.map(
            (_, i) => textField(1600).safeParse(form.get("answer" + i)).data,
          )
        if (answers.some((a) => !a)) return invalid
        ok = await advance(post, {
          stage: "drafting",
          answers: answers as string[],
          requestedAt,
        })
      }
    } else if (
      ["editing", "approved"].includes(post.stage) &&
      (action === "save" || action === "submit")
    ) {
      const draft = articleSchema.safeParse({
        title: form.get("title"),
        summary: form.get("summary"),
        body: form.get("body"),
      })
      if (!draft.success) return invalid
      if (action === "submit") {
        const issue = publicationIssue(draft.data)
        if (issue) return issue
        if (Date.now() - post.requestedAt.getTime() < 30000)
          return "Wait 30 seconds between editor requests."
      }
      ok = await advance(post, {
        draft: draft.data,
        stage: action === "submit" ? "reviewing" : "editing",
        ...(action === "submit" ? { requestedAt } : {}),
      })
    }
    if (!ok) return stale
  }
  revalidatePath("/member/blog")
  revalidatePath("/member/admin/blog")
  return ""
}
