import { BlogBody } from "@/components/molecules/BlogBody"
import { Suspense } from "react"
import Link from "next/link"
import { getArticle } from "@/lib/blog/public"
import { buildPageMetadata } from "@/lib/metadata"
import { productPath } from "@/lib/routes"
import { resolveSiteUrl } from "@/lib/siteConfig"

type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const p = await getArticle((await params).slug)
  const canonical = "/blog/" + p.id
  return buildPageMetadata({
    title: p.title,
    description: p.summary,
    canonical,
    openGraph: {
      type: "article",
      title: p.title,
      description: p.summary,
      url: canonical,
      publishedTime: p.publishedAt?.toISOString(),
      modifiedTime: p.revisedAt?.toISOString(),
    },
  })
}
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-10">Loading article…</p>}>
      <Article {...props} />
    </Suspense>
  )
}
async function Article({ params }: Props) {
  const p = await getArticle((await params).slug)
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title,
    description: p.summary,
    datePublished: p.publishedAt,
    dateModified: p.revisedAt,
    mainEntityOfPage: resolveSiteUrl() + "/blog/" + p.id,
    author: {
      "@type": "Organization",
      name: p.byline,
      url: resolveSiteUrl() + productPath(p.product.slug),
    },
  }
  return (
    <article className="mx-auto max-w-3xl px-6 py-14 wrap-anywhere text-[#153b34]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <Link className="font-medium text-teal-700 hover:underline" href="/blog">
        ← Founder blog
      </Link>
      <header className="my-10 space-y-6 border-b border-teal-900/15 pb-8">
        <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          {p.title}
        </h1>
        <p className="text-xl leading-8 text-slate-600">{p.summary}</p>
        <p className="text-sm">
          By{" "}
          <Link
            className="font-semibold underline"
            rel="sponsored"
            href={productPath(p.product.slug)}
          >
            {p.byline}
          </Link>{" "}
          · Updated {p.revisedAt?.toISOString().slice(0, 10)} · Sponsored ·
          AI-assisted, editorially reviewed
        </p>
      </header>
      <BlogBody body={p.body} />
    </article>
  )
}
