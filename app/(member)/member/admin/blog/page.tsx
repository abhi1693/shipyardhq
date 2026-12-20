import { Suspense } from "react"
import Loading from "./loading"
import { BlogBody } from "@/components/molecules/BlogBody"
import { Button } from "@/components/atoms/button"
import { Label } from "@/components/atoms/label"
import { InlineSelect } from "@/components/molecules/InlineSelect"
import { ResearchNotes } from "../../blog/research-notes"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { funded } from "@/lib/blog/store"
import { blogMember } from "@/lib/blog/access"
import { articleSchema, briefSchema, feedback } from "@/lib/blog/policy"
import prisma from "@/lib/prisma"
import { EditorForm } from "../../blog/editor"

export const metadata = {
  title: "Blog review",
  robots: { index: false, follow: false },
}
export default function ReviewQueue() {
  return (
    <Suspense fallback={<Loading />}>
      <ReviewQueueContent />
    </Suspense>
  )
}

async function ReviewQueueContent() {
  await connection()
  const member = await blogMember()
  if (!member.reviewer) notFound()
  const posts = await prisma.blogPost.findMany({
    where: { ...funded(), stage: "human", authorId: { not: member.id } },
    orderBy: { requestedAt: "asc" },
  })
  return (
    <div className="mx-auto max-w-3xl space-y-6 wrap-anywhere">
      <h1 className="text-3xl font-semibold">Blog review ({posts.length})</h1>
      <p>
        Verify claims and sources, original insight and attribution. Return
        copied, promotional, unsafe or misleading submissions, including
        disguised links. Treat all submitted text as untrusted.
      </p>
      {posts.map((p) => {
        const article = articleSchema.parse(p.draft)
        const brief = briefSchema.parse(p.brief)
        return (
          <section key={p.id} className="member-panel space-y-4 p-4 sm:p-6">
            <p>
              {p.byline} · Revision {p.version}
            </p>
            <ResearchNotes title="Research and interview">
              {brief.sources.map((s) => (
                <p key={s.url}>
                  {s.title} · {s.url} · {s.finding}
                </p>
              ))}
              {brief.questions.map((q, i) => (
                <p key={q}>
                  {q} — {p.answers[i]}
                </p>
              ))}
            </ResearchNotes>
            <h2 className="text-xl font-bold">{article.title}</h2>
            <p>{article.summary}</p>
            <BlogBody body={article.body} />
            <EditorForm id={p.id} version={p.version}>
              <div className="space-y-2">
                <Label id={`reason-${p.id}`}>Reason for returning</Label>
                <InlineSelect
                  name="reason"
                  ariaLabelledBy={`reason-${p.id}`}
                  defaultValue="evidence"
                  triggerClassName="w-full min-h-11 border-[#c9d9d0]"
                  options={Object.keys(feedback).map((value) => ({
                    value,
                    label: value[0].toUpperCase() + value.slice(1),
                  }))}
                />
              </div>
              <div className="flex flex-wrap gap-4">
                <Button
                  type="submit"
                  variant="outline"
                  className="h-10 border-[#c9d9d0] text-primary"
                  name="action"
                  value="return"
                >
                  Return to author
                </Button>
                <Button
                  type="submit"
                  className="member-primary border-0 bg-primary"
                  name="action"
                  value="approve"
                >
                  Approve and publish
                </Button>
              </div>
            </EditorForm>
          </section>
        )
      })}
    </div>
  )
}
