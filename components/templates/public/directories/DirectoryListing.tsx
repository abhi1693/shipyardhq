import Link from "next/link"
import { ChartNoAxesColumn, Plus, Link2, Link2Off, Clock3 } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { Disclosure } from "@/components/atoms/disclosure"
import { JsonLdScript } from "next-seo"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import {
  directoryCollectionPath,
  directoryPath,
  DIRECTORIES_PATH,
  HOME_PATH,
} from "@/lib/routes"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { buildFaqStructuredData } from "@/lib/seo/faq"
import { directoryImagePath } from "@/lib/directories/seo"
import { guideTitle, submissionFaqs } from "@/lib/directories/content"
import type { Listing } from "@/lib/directories/collections"
import { DirectoryArticle } from "./DirectoryArticle"
import { DirectoryBrowser } from "./DirectoryBrowser"
import {
  CollectionLinks,
  DirectoryBreadcrumb,
  Resources,
} from "./DirectoryNavigation"

const featured = [
  { slug: "free-dofollow", icon: Link2 },
  { slug: "no-backlink", icon: Link2Off },
  { slug: "highest-dr", icon: ChartNoAxesColumn },
  { slug: "recent", icon: Clock3 },
]

function Intro({ listing }: { listing: Listing }) {
  const { title, description, slug, links, items } = listing
  const free = links.find((l) => l.slug === "free")
  const followed = links.find((l) => l.slug === "dofollow")
  return (
    <>
      {slug && (
        <DirectoryBreadcrumb
          name={links.find((l) => l.slug === slug)?.label ?? title}
        />
      )}
      <h1>
        {title}
        <span aria-hidden>.</span>
      </h1>
      {slug || !items.length ? (
        <p>{description}</p>
      ) : (
        <p>
          {items.length === 1
            ? "Explore one place to submit your app."
            : `Compare ${items.length} places to submit your app.`}
          {free && (
            <>
              {" "}
              <Link
                className="sd-text-link"
                href={directoryCollectionPath("free")}
              >
                {free.count} {free.count === 1 ? "has" : "have"} a free option
              </Link>
            </>
          )}
          {free && followed ? " and " : " "}
          {followed && (
            <Link
              className="sd-text-link"
              href={directoryCollectionPath("dofollow")}
            >
              {followed.count} {followed.count === 1 ? "has" : "have"} dofollow
              links
            </Link>
          )}
          {(free || followed) && "."}
        </p>
      )}
      <nav className="sd-shortcuts" aria-label="Recommended collections">
        {featured.map(({ slug: key, icon: Icon }) => {
          const link = links.find((l) => l.slug === key)
          if (!link) return null
          return (
            <Button
              key={key}
              variant="outline"
              className="shadow-none"
              size={null}
              asChild
            >
              <Link
                aria-current={slug === key ? "page" : undefined}
                href={directoryCollectionPath(key)}
                prefetch={false}
              >
                <Icon size={16} aria-hidden />
                {link.label}
              </Link>
            </Button>
          )
        })}
      </nav>
    </>
  )
}

export function DirectoryListing({ listing }: { listing: Listing }) {
  const { items, title, slug, path, description, links, sort, article } =
    listing
  const base = resolveSiteUrl()
  const listId = base + path + "#directories"
  const other = links.filter(
    (l) =>
      l.slug !== slug &&
      !featured.some((f) => f.slug === l.slug) &&
      (!["free", "dofollow"].includes(l.slug) || slug),
  )
  const breadcrumbs = [
    { name: "Home", path: HOME_PATH },
    { name: "Startup directories", path: DIRECTORIES_PATH },
    ...(slug ? [{ name: title, path }] : []),
  ]
  const data = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": listId,
    name: title,
    description,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: base + directoryPath(item.slug),
      item: {
        "@type": "WebPage",
        "@id": base + directoryPath(item.slug) + "#webpage",
        name: guideTitle(item),
        url: base + directoryPath(item.slug),
        description: item.summary,
      },
    })),
  }
  return (
    <div className="browse-page sd-page" data-taxonomy-directory>
      <CoreStructuredData
        webPage={{
          type: "CollectionPage",
          name: title,
          primaryImageOfPage: base + directoryImagePath(path),
          keywords: [title, "app submission", "startup listings"],
          description,
          path,
          mainEntity: { type: "ItemList", id: listId },
        }}
        breadcrumbs={{ items: breadcrumbs }}
        scriptKeyPrefix="submission-list"
      />
      <JsonLdScript data={data} scriptKey="submission-list-items" />
      {!slug && (
        <JsonLdScript
          data={buildFaqStructuredData(submissionFaqs, { pageUrl: path })}
          scriptKey="submission-list-faq"
        />
      )}
      <DirectoryBrowser
        items={items}
        defaultSort={sort}
        intro={<Intro listing={listing} />}
        rail={
          !slug && (
            <>
              <CollectionLinks links={other} label="Browse collections" />
              <Resources />
            </>
          )
        }
      >
        <div className="sd-notes">
          <p>
            Check each guide for the submission terms, link evidence and review
            date. Domain Rating measures the host’s backlink profile. The table
            only shows scores checked in the last 30 days.
          </p>
          <DirectoryArticle article={article} />
          {slug ? (
            <Link
              className="sd-text-link justify-self-start"
              href={DIRECTORIES_PATH}
            >
              Browse all directories
            </Link>
          ) : (
            <section className="sd-panel sd-faq">
              <h2>About the directory list</h2>
              {submissionFaqs.map((f) => (
                <Disclosure
                  key={f.question}
                  showIndicator={false}
                  summary={
                    <>
                      {f.question}
                      <Plus size={16} aria-hidden />
                    </>
                  }
                >
                  <p>{f.answer}</p>
                </Disclosure>
              ))}
            </section>
          )}
        </div>
      </DirectoryBrowser>
      {slug && (
        <div className="sd-explore">
          <CollectionLinks links={other} label="Browse collections" />
          <Resources />
        </div>
      )}
    </div>
  )
}
