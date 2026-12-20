import {
  ArrowRight,
  MessagesSquare,
  PenLine,
  ScanSearch,
  ShieldCheck,
} from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"
import { Button } from "@/components/atoms/button"
import { Image } from "@/components/atoms/image"
import { Skeleton, SkeletonRegion } from "@/components/atoms/skeleton"
import { GuideCard } from "@/components/templates/public/guides/GuideCard"
import { wordCount } from "@/lib/blog/policy"
import { listArticles } from "@/lib/blog/public"
import { GUIDES } from "@/lib/guides/catalog"
import { buildPageMetadata } from "@/lib/metadata"
import { GUIDES_PATH, ADVERTISE_PATH } from "@/lib/routes"
import "../guides/guides.css"
import "./blog.css"

export const metadata = buildPageMetadata({
  title: "Founder blog",
  description:
    "First-hand lessons from the people building products on Shipyard HQ.",
  canonical: "/blog",
})

const picks = new Set([
  "customer-discovery-interviews",
  "saas-pricing-first-plan",
  "product-launch-checklist",
])
const steps = [
  [
    ScanSearch,
    "Pick a topic",
    "Our AI editor researches your product and checks public sources.",
  ],
  [
    MessagesSquare,
    "Add your experience",
    "Answer 3–5 questions about what you tried and what changed.",
  ],
  [
    PenLine,
    "Edit your draft",
    "Check the facts and put the article in your own words.",
  ],
  [
    ShieldCheck,
    "Submit for review",
    "Every article and update goes through review before publication.",
  ],
] as const

function WriteLink() {
  return (
    <Button
      asChild
      className="h-10 rounded-lg border-0 bg-[#173d50] px-4 font-semibold shadow-none hover:bg-[#24566b]"
    >
      <Link href="/member/blog">
        <PenLine aria-hidden /> Write an article
      </Link>
    </Button>
  )
}

export default function Blog() {
  return (
    <div className="guides-surface">
      <div className="blog-library">
        <header className="blog-intro">
          <h1>
            Founder blog<span className="text-[#d97832]">.</span>
          </h1>
          <p>
            First-hand lessons from founders building, launching and growing
            their products.
          </p>
        </header>
        <div className="min-w-0">
          <Suspense
            fallback={
              <SkeletonRegion label="Loading founder articles">
                <Skeleton className="h-56" tone="soft" />
              </SkeletonRegion>
            }
          >
            <Articles />
          </Suspense>
        </div>
        <aside className="blog-publishing" aria-labelledby="blog-publish-title">
          <h2 id="blog-publish-title">How publishing works</h2>
          <ol>
            {steps.map(([Icon, title, detail]) => (
              <li key={title}>
                <Icon aria-hidden size={18} />
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="blog-plan">
            <h3>Individual articles</h3>
            <p>
              Buy one article at a time. Publish up to one per product every
              seven days, subject to editorial review.
            </p>
            <Link href={ADVERTISE_PATH + "#article"}>
              View article service <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
        </aside>
        <section className="blog-guides" aria-labelledby="blog-guides-title">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 id="blog-guides-title">Founder guides</h2>
            <Link href={GUIDES_PATH}>
              All guides <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <ul className="guide-cards">
            {GUIDES.filter((g) => picks.has(g.slug))
              .reverse()
              .map((guide) => (
                <GuideCard key={guide.slug} guide={guide} heading="h3" />
              ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

async function Articles() {
  const posts = await listArticles()
  if (!posts.length)
    return (
      <section className="blog-invite">
        <div>
          <h2>Be the first to share your story</h2>
          <p>
            What did your first customers teach you? Share a decision you made,
            what happened next and what you’d do differently.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <WriteLink />
            <span className="text-[13px] text-[#465e65]">
              One-time purchase
            </span>
          </div>
        </div>
        <div className="blog-invite-art">
          <Image
            eager
            unoptimized
            fill
            src="/images/shipyard-sailboat.avif"
            alt=""
            className="object-cover object-[center_37%]"
          />
        </div>
      </section>
    )
  return (
    <section className="blog-feed">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Latest articles</h2>
        <WriteLink />
      </div>
      <ul>
        {posts.map((p) => (
          <li key={p.id}>
            <Link
              href={"/blog/" + p.id}
              className="group block py-5 wrap-anywhere"
            >
              <div className="guide-card-meta">
                <span>{p.byline} · Sponsored</span>
                <span>
                  {p.publishedAt && (
                    <time dateTime={p.publishedAt.toISOString()}>
                      {date.format(p.publishedAt)}
                    </time>
                  )}{" "}
                  · {Math.ceil(wordCount(p.body) / 200)} min read
                </span>
              </div>
              <h3 className="my-2 text-xl font-bold tracking-tight group-hover:underline">
                {p.title}
              </h3>
              <p className="text-[15px] leading-6 text-[#465e65]">
                {p.summary}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
