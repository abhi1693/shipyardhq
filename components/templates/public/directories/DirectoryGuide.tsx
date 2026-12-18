import Link from "next/link"
import { CalendarCheck, CircleCheck, Plus } from "lucide-react"
import { DirectoryArticle } from "./DirectoryArticle"
import { Disclosure } from "@/components/atoms/disclosure"
import { Image } from "@/components/atoms/image"
import {
  coverVariant,
  coverWidths,
  directoryMediaUrl,
} from "@/lib/directories/media"
import { buildFaqStructuredData } from "@/lib/seo/faq"
import { directoryAuthor, submissionArticle } from "@/lib/directories/seo"
import { JsonLdScript } from "next-seo"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import {
  directoryPath,
  DIRECTORIES_PATH,
  HOME_PATH,
  EDITORIAL_POLICY_PATH,
  guidePath,
  directoryCollectionPath,
  productTypePath,
} from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"
import { getProductTypeMeta } from "@/lib/product-types/models"
import {
  pricingLabels,
  methodLabels,
  linkLabels,
  linkEvidenceLabels,
  reciprocalLabels,
  formatDate,
  isoDate,
  type Directory,
} from "@/lib/directories/catalog"
import {
  guideDescription,
  guideTitle,
  guideFacts,
  readingFor,
} from "@/lib/directories/content"
import type { getGuide } from "@/lib/directories/collections"
import {
  DirectoryLogo,
  Destination,
  SubmissionLink,
  Attribution,
  GuideLink,
  Rating,
} from "./DirectoryParts"
import {
  CollectionLinks,
  DirectoryBreadcrumb,
  Resources,
} from "./DirectoryNavigation"

function Facts({ item }: { item: Directory }) {
  const latest = item.ratings[0]
  return (
    <section className="sd-facts">
      <h2>Submission details</h2>
      <dl>
        <div>
          <dt>Cost</dt>
          <dd>{pricingLabels[item.pricing]}</dd>
        </div>
        <div>
          <dt>Method</dt>
          <dd>{methodLabels[item.method]}</dd>
        </div>
        <div>
          <dt>Listing link</dt>
          <dd>{linkLabels[item.linkType]}</dd>
        </div>
        {item.linkEvidence !== "unknown" && (
          <div>
            <dt>Link evidence</dt>
            <dd>{linkEvidenceLabels[item.linkEvidence]}</dd>
          </div>
        )}
        <div>
          <dt>Link back</dt>
          <dd>{reciprocalLabels[item.reciprocal]}</dd>
        </div>
        <div>
          <dt>Domain Rating</dt>
          <dd>{item.rating ?? "Unavailable"}</dd>
        </div>
      </dl>
      {latest && (
        <p>
          {item.stale
            ? "Stale rating from"
            : item.rating === null
              ? "Last measured"
              : "Rating checked"}{" "}
          {formatDate(latest.measuredOn)}
          <br />
          <Attribution />
        </p>
      )}
      {item.ratings.length > 1 && item.rating !== null && (
        <Disclosure
          showIndicator={false}
          summary={
            <>
              Rating history <Plus size={16} aria-hidden />
            </>
          }
        >
          <dl>
            {item.ratings.map((r) => (
              <div key={isoDate(r.measuredOn)}>
                <dt>{formatDate(r.measuredOn)}</dt>
                <dd>{r.rating}</dd>
              </div>
            ))}
          </dl>
          <Attribution />
        </Disclosure>
      )}
      <Destination item={item} full />
      <a
        className="sd-host"
        href={"https://" + item.domain}
        target="_blank"
        rel="noopener noreferrer"
      >
        {item.domain.replace(/^www\./, "")}{" "}
      </a>
    </section>
  )
}

export function DirectoryGuide({
  guide,
}: {
  guide: NonNullable<ReturnType<typeof getGuide>>
}) {
  const { item, category, categorySlug, links, similar } = guide
  const title = guideTitle(item)
  const description = guideDescription(item)
  const path = directoryPath(item.slug)
  const { article, instructions } = submissionArticle(item)
  const reading = readingFor(item)
  const currentCategory = links.find((l) => l.slug === categorySlug)
  const facts = guideFacts(item)
  return (
    <div className="browse-page sd-page" data-taxonomy-directory>
      <CoreStructuredData
        scriptKeyPrefix="directory-guide"
        webPage={{
          name: title,
          path,
          description,
          datePublished: article.datePublished,
          dateModified: article.dateModified,
          primaryImageOfPage: article.image,
          keywords: [item.name, category, "submission guide"],
          mainEntity: { type: "Article", id: article["@id"] },
        }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "Startup directories", path: DIRECTORIES_PATH },
            ...(currentCategory
              ? [
                  {
                    name: currentCategory.label,
                    path: directoryCollectionPath(categorySlug),
                  },
                ]
              : []),
            { name: item.name, path },
          ],
        }}
      />
      <JsonLdScript data={article} scriptKey="directory-article" />
      <JsonLdScript
        data={buildFaqStructuredData(facts, { pageUrl: path })}
        scriptKey="directory-faq"
      />
      <JsonLdScript data={instructions} scriptKey="directory-howto" />
      <article className="browse-shell sd-guide">
        <header className="browse-intro">
          <DirectoryBreadcrumb name={item.name} category={currentCategory} />
          <div className="sd-guide-title">
            <DirectoryLogo item={item} />
            <h1>
              {title}
              {!/[.?!]$/.test(title) && <span aria-hidden>.</span>}
            </h1>
          </div>
          <p>{description}</p>
          <div className="sd-byline">
            <div>
              By{" "}
              <Link className="sd-text-link" href={EDITORIAL_POLICY_PATH}>
                {directoryAuthor}
              </Link>
            </div>
            {item.publishedAt && (
              <span>
                Published{" "}
                <time dateTime={article.datePublished}>
                  {formatDate(item.publishedAt)}
                </time>
              </span>
            )}
            <div className="sd-review-date">
              <CalendarCheck size={15} aria-hidden />
              Guide checked{" "}
              <time dateTime={isoDate(item.verifiedAt)}>
                {formatDate(item.verifiedAt)}
              </time>
            </div>
          </div>
        </header>
        <aside className="browse-sidebar" aria-label="Directory details">
          <Facts item={item} />
          <CollectionLinks
            label="Related collections"
            links={links.filter(
              (l) => l.slug !== categorySlug && l.slug !== "recent",
            )}
          />
          <Link href={guidePath(reading.slug)} className="sd-reading">
            <DirectoryCover cover={reading.cover} sidebar />
            <span>{reading.title}</span>
          </Link>
          <Resources omit={reading.slug} />
        </aside>
        <div className="browse-results sd-guide-body">
          {item.cover && <DirectoryCover cover={item.cover} />}
          <section className="sd-panel">
            <h2>Who can submit</h2>
            <p>{item.eligibility}</p>
            {item.productTypes.some((t) => t !== "other") && (
              <nav
                className="sd-types"
                aria-label="Explore similar products on Shipyard"
              >
                Explore on Shipyard
                {item.productTypes.map((value) => {
                  const type = getProductTypeMeta(value)
                  return type && value !== "other" ? (
                    <Link
                      className="sd-text-link"
                      key={value}
                      href={productTypePath(type.slug)}
                    >
                      {type.label}
                    </Link>
                  ) : null
                })}
              </nav>
            )}
          </section>
          <section className="sd-panel">
            <h2>What to prepare</h2>
            <ul className="sd-checklist">
              {item.requirements.map((req) => (
                <li key={req}>
                  <CircleCheck size={17} aria-hidden />
                  {req}
                </li>
              ))}
            </ul>
          </section>
          <section className="sd-panel">
            <h2>How to submit</h2>
            <ol className="sd-steps">
              {item.steps.map((step, i) => (
                <li id={"step-" + (i + 1)} key={step}>
                  {step}
                </li>
              ))}
            </ol>
            <SubmissionLink
              className="sd-text-link sd-action"
              url={item.submissionUrl}
              label={
                "Open " +
                item.name +
                (item.instructionsOnly ? " instructions" : " submission page")
              }
            >
              Open {item.name}{" "}
              {item.instructionsOnly ? "instructions" : "submission page"}
            </SubmissionLink>
          </section>
          {guide.article && <DirectoryArticle article={guide.article} />}
          <section className="sd-panel sd-policies">
            {facts.map((f) => (
              <div key={f.question}>
                <h2>{f.question}</h2>
                <p>{f.answer}</p>
              </div>
            ))}
            <div className="sd-sources">
              <a
                className="sd-text-link"
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Official source
              </a>
              {item.linkSourceUrl && item.linkSourceUrl !== item.sourceUrl && (
                <a
                  className="sd-text-link"
                  href={item.linkSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {linkEvidenceLabels[item.linkEvidence]}{" "}
                </a>
              )}
              <a
                className="sd-text-link"
                href={
                  "mailto:" +
                  siteConfig.adminEmail +
                  "?subject=" +
                  encodeURIComponent("Directory correction: " + item.name)
                }
              >
                Report a correction
              </a>
            </div>
          </section>
          {similar.length > 0 && (
            <section>
              <h2>Similar directories</h2>
              <ul className="browse-list">
                {similar.map((d) => (
                  <li className="browse-row sd-similar" key={d.slug}>
                    <GuideLink item={d} />
                    <span>{pricingLabels[d.pricing]}</span>
                    <Rating item={d} />
                  </li>
                ))}
              </ul>
              <p className="sd-attribution">
                <Attribution />
              </p>
            </section>
          )}
        </div>
      </article>
    </div>
  )
}

function DirectoryCover({
  cover,
  sidebar = false,
}: {
  cover: string
  sidebar?: boolean
}) {
  const src = directoryMediaUrl(cover)
  const srcSet = [
    ...coverWidths.map(
      (width) => `${directoryMediaUrl(coverVariant(cover, width))} ${width}w`,
    ),
    `${src} 1200w`,
  ].join(", ")
  const sizes = sidebar
    ? "(max-width: 960px) 94vw, (max-width: 1145px) 252px, (max-width: 1455px) 22vw, 320px"
    : "(max-width: 960px) 94vw, (max-width: 1145px) calc(94vw - 276px), (max-width: 1455px) 70vw, (max-width: 1700px) calc(94vw - 356px), 1242px"
  return (
    <Image
      src={src}
      alt=""
      className={sidebar ? undefined : "sd-cover"}
      width={1200}
      height={630}
      unoptimized
      fallback={null}
      sources={[{ type: "image/webp", srcSet, sizes }]}
    />
  )
}
