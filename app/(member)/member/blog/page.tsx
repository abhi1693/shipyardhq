import { Suspense } from "react"
import Loading from "./loading"
import { Button } from "@/components/atoms/button"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { ResearchNotes } from "./research-notes"
import {
  Search,
  MessagesSquare,
  FilePenLine,
  ShieldCheck,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react"
import { StartArticle } from "./start"
import { ADVERTISE_PATH } from "@/lib/routes"
import Link from "next/link"
import { connection } from "next/server"
import { blogMember } from "@/lib/blog/access"
import { eligible, nextArticleAt, funded } from "@/lib/blog/store"
import { balances } from "@/lib/server/commerce/ledger"
import { articleSchema, briefSchema } from "@/lib/blog/policy"
import prisma from "@/lib/prisma"
import { EditorForm, Refresh } from "./editor"

export const metadata = {
  title: "Blog studio",
  robots: { index: false, follow: false },
}
const stages = {
  research: "Researching",
  interview: "Interview",
  drafting: "Writing",
  editing: "Draft",
  reviewing: "Checking article",
  human: "Human review",
  approved: "Published",
}

type Props = { searchParams: Promise<{ product?: string }> }
export default function BlogStudio(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <BlogStudioContent {...props} />
    </Suspense>
  )
}

async function BlogStudioContent({ searchParams }: Props) {
  await connection()
  const member = await blogMember()
  const now = new Date()
  const [params, balance, products] = await Promise.all([
    searchParams,
    balances(member.id),
    prisma.product.findMany({
      where: eligible(member.id),
      select: {
        id: true,
        name: true,
        slug: true,
        blogPosts: {
          where: { ...funded(), authorId: member.id },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
  ])
  const count = balance.article ?? 0
  const available = count
    ? products
        .filter(
          (p) =>
            !p.blogPosts.length ||
            nextArticleAt(p.blogPosts[0].createdAt) <= now,
        )
        .sort(
          (a, b) =>
            Number(b.slug === params.product) -
            Number(a.slug === params.product),
        )
        .map((p) => ({ id: p.id, name: p.name, count }))
    : []
  const posts = products.flatMap((p) =>
    p.blogPosts.map((post) => ({ ...post, product: p.name })),
  )
  return (
    <div className="@container">
      <header className="member-heading">
        <div>
          <h1>Blog studio</h1>
          <p>Write and publish articles about your product on Shipyard HQ.</p>
        </div>
        <div className="flex gap-4">
          {member.reviewer && (
            <Link className="member-link" href="/member/admin/blog">
              Review queue
            </Link>
          )}
          <Link
            className="member-link inline-flex items-center gap-1"
            href="/blog"
          >
            View founder blog <ArrowUpRight aria-hidden size={16} />
          </Link>
        </div>
      </header>
      {available.length ? (
        <div className="mb-6 grid gap-5 @min-[800px]:grid-cols-[minmax(0,1.9fr)_minmax(280px,1fr)]">
          <StartArticle products={available} key={posts.length} />
          <aside className="member-panel flex flex-col">
            <header className="member-panel-heading min-h-16 border-b border-[#dbe5df]">
              <h2>How it works</h2>
            </header>
            <ol className="flex flex-1 flex-col justify-between p-5">
              {(
                [
                  [
                    Search,
                    "Research",
                    "We check your listing and search the web for relevant sources.",
                  ],
                  [
                    MessagesSquare,
                    "Interview",
                    "Answer 3–5 questions about your first-hand experience.",
                  ],
                  [
                    FilePenLine,
                    "Draft and edit",
                    "Review the AI draft and refine it to 2,500–3,000 words.",
                  ],
                  [
                    ShieldCheck,
                    "Editorial review",
                    "Every submission and later edit needs approval before it goes live.",
                  ],
                ] as const
              ).map(([Icon, title, description]) => (
                <li
                  key={title}
                  className="relative flex flex-1 gap-3 pb-5 last:flex-none last:pb-0 not-last:before:absolute not-last:before:inset-y-0 not-last:before:left-4 not-last:before:border-l not-last:before:border-[#c9d9d0]"
                >
                  <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-[#eaf5ef] text-primary ring-4 ring-white">
                    <Icon size={16} aria-hidden />
                  </span>
                  <div>
                    <h3 className="pt-1 text-sm font-semibold">{title}</h3>
                    <p className="mt-1 text-[13px] leading-5 text-[#526964]">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      ) : (
        <section className="member-panel mb-6 space-y-3 p-6">
          <h2 className="font-semibold">
            {!products.length
              ? "Publish a product to get started"
              : !count
                ? "Write your next founder article"
                : "Your next article"}
          </h2>
          <p className="text-sm text-[#526964]">
            {!products.length
              ? "Use your article purchase on any published product you own."
              : !count
                ? "One purchase covers research, an interview, a draft and editorial review. Edits and retries are included."
                : "You can start a new article for each product every seven days. Next opening " +
                  new Date(
                    Math.min(
                      ...products.map((p) =>
                        nextArticleAt(p.blogPosts[0].createdAt).getTime(),
                      ),
                    ),
                  ).toUTCString() +
                  "."}
          </p>
          {(!products.length || !count) && (
            <Button asChild className="member-primary bg-primary">
              <Link
                href={
                  !products.length
                    ? "/member/products/add"
                    : ADVERTISE_PATH + "#article"
                }
              >
                {!products.length ? "Launch free" : "View article service"}
              </Link>
            </Button>
          )}
        </section>
      )}
      {posts.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Your articles ({posts.length})</h2>
          {!available.length && (
            <span className="text-[13px] text-[#526964]">
              No new articles available · Edits and retries included
            </span>
          )}
        </div>
      )}
      {posts.some((p) =>
        ["research", "drafting", "reviewing"].includes(p.stage),
      ) && <Refresh />}
      {posts.map((p) => {
        const brief = briefSchema.safeParse(p.brief).data
        const editable = p.stage === "editing" || p.stage === "approved"
        return (
          <section
            key={p.id}
            className="member-panel mb-5 space-y-5 p-4 wrap-anywhere sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-primary">{p.product}</p>
              <span
                className="member-status"
                data-status={
                  p.stage === "approved"
                    ? "published"
                    : p.stage === "editing"
                      ? "scheduled"
                      : ""
                }
              >
                {stages[p.stage]}
              </span>
            </div>
            <h3 className="text-xl font-semibold tracking-tight">{p.topic}</h3>
            {["research", "drafting", "reviewing"].includes(p.stage) && (
              <p className="flex items-center gap-2 text-sm">
                <LoaderCircle
                  size={16}
                  className="motion-safe:animate-spin"
                  aria-hidden
                />
                {p.stage === "research"
                  ? "Checking sources and preparing your questions…"
                  : p.stage === "drafting"
                    ? "Writing your draft from the interview…"
                    : "Checking your article before publication…"}
              </p>
            )}
            {p.publishedAt && (
              <Link className="member-link" href={"/blog/" + p.id}>
                View approved version
              </Link>
            )}
            {p.feedback && (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
                {p.feedback}
              </p>
            )}
            {brief && (
              <ResearchNotes
                title={`Research notes (${brief.sources.length} sources)`}
              >
                <p className="my-3">{brief.angle}</p>
                {brief.sources.map((s) => (
                  <p className="mb-2 text-sm" key={s.url}>
                    <strong>{s.title}</strong> · {s.finding}
                    <br />
                    {s.url}
                  </p>
                ))}
              </ResearchNotes>
            )}
            {(editable || p.stage === "interview") && (
              <EditorForm
                key={p.version}
                id={p.id}
                version={p.version}
                article={editable ? articleSchema.parse(p.draft) : undefined}
              >
                {p.stage === "interview" &&
                  (brief ? (
                    <>
                      <p className="text-sm text-[#526964]">
                        Share specific examples in your own words. Skip
                        sensitive details and links.
                      </p>
                      {brief.questions.map((q, i) => (
                        <Label key={q}>
                          {i + 1}. {q}
                          <Textarea
                            className="min-h-28"
                            name={"answer" + i}
                            defaultValue={p.answers[i]}
                            required
                            maxLength={1600}
                            rows={4}
                          />
                        </Label>
                      ))}
                      <Button
                        type="submit"
                        className="member-primary border-0 bg-primary"
                        name="action"
                        value="draft"
                      >
                        Write draft
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="submit"
                      className="member-primary border-0 bg-primary"
                      name="action"
                      value="retry"
                    >
                      Retry research
                    </Button>
                  ))}
              </EditorForm>
            )}
          </section>
        )
      })}
    </div>
  )
}
