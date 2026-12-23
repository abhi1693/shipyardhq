import { ArrowRight, CalendarDays } from "lucide-react"
import { Disclosure } from "@/components/atoms/disclosure"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import type { ReactNode } from "react"
import { GuideCover } from "@/components/atoms/guide-cover"
import Link from "next/link"
import { JsonLdScript } from "next-seo"

import { GuideCard } from "./GuideCard"
import { GuidePromotion } from "./GuidePromotion"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import type { GuideDefinition } from "@/lib/guides/catalog"
import { getGuide } from "@/lib/guides/catalog"
import {
  DIRECTORIES_PATH,
  EDITORIAL_POLICY_PATH,
  GUIDES_PATH,
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  guidePath,
} from "@/lib/routes"
import { buildFaqStructuredData } from "@/lib/seo/faq"
import {
  buildGuideArticle,
  formatGuideDate,
  getGuideAuthor,
} from "@/lib/guides/provenance"
import { siteConfig } from "@/lib/siteConfig"

export function GuidePage({
  guide,
  sponsorships,
}: {
  guide: GuideDefinition
  sponsorships?: ReactNode
}) {
  const path = guidePath(guide.slug)
  const pageUrl = new URL(path, siteConfig.url).toString()
  const relatedGuides = guide.relatedSlugs
    .map((slug) => getGuide(slug))
    .filter((item) => item !== undefined)
  const faq = buildFaqStructuredData(guide.faqs, { pageUrl: path })
  const article = buildGuideArticle(guide, pageUrl)
  const author = getGuideAuthor(guide)

  const contents = (
    <ul>
      {guide.sections.map((section) => (
        <li key={section.id}>
          <a href={`#${section.id}`}>{section.navTitle ?? section.title}</a>
        </li>
      ))}
      {Boolean(guide.sources?.length) && (
        <li>
          <a href="#sources">References</a>
        </li>
      )}
      {guide.faqs.length > 0 && (
        <li>
          <a href="#questions">Frequently asked questions</a>
        </li>
      )}
    </ul>
  )
  return (
    <div className="guides-surface">
      <CoreStructuredData
        scriptKeyPrefix={`guide-${guide.slug}`}
        webPage={{
          path,
          name: guide.title,
          description: guide.metaDescription,
        }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "Guides", path: GUIDES_PATH },
            { name: guide.title, path },
          ],
        }}
      />
      <JsonLdScript data={article} scriptKey={`guide-${guide.slug}-article`} />
      <JsonLdScript data={faq} scriptKey={`guide-${guide.slug}-faq`} />

      <div className="guide-reader">
        <header className="guide-reader-intro">
          <div className="guide-reader-heading">
            <div className="guide-trail">
              <Link href={GUIDES_PATH}>Founder guides</Link>
              <span aria-hidden="true">/</span>
              <span>{guide.eyebrow}</span>
            </div>
            <h1>{guide.title}</h1>
            <p className="guide-lede">{guide.lede}</p>
            <div className="guide-byline">
              <span>By {author.name}</span>
              <span>{guide.readingMinutes} min read</span>
              <span>
                Edition of{" "}
                <time dateTime={guide.editionDate}>
                  {formatGuideDate(guide.editionDate)}
                </time>
              </span>
            </div>
          </div>
          {guide.cover && (
            <GuideCover
              sizes="(max-width: 959px) 100vw, 40vw"
              src={guide.cover}
              className="guide-cover"
              eager
            />
          )}
        </header>
        <div className="guide-contents-rail">
          <div className="guide-contents-stack">
            <nav aria-label="Guide contents" className="guide-contents">
              <div className="guide-contents-wide">
                <h2>In this guide</h2>
                {contents}
              </div>
              <Disclosure
                className="guide-contents-mobile"
                summary="In this guide"
              >
                {contents}
              </Disclosure>
            </nav>
            <div className="guide-carbon" data-public-ad-slot>
              <CarbonAd
                pathname={path}
                variant="cover"
                placeholderTimeoutMs={1500}
              />
            </div>
          </div>
        </div>
        <article className="guide-prose" aria-label={guide.title}>
          <section className="guide-example">
            <h2>{guide.example.title}</h2>
            <dl>
              {guide.example.rows.map(({ label, text }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
            <p>{guide.directAnswer}</p>
          </section>
          {sponsorships && <GuidePromotion>{sponsorships}</GuidePromotion>}
          {guide.sections.map((section) => (
            <section key={section.id} id={section.id} tabIndex={-1}>
              <h2>{section.title}</h2>
              <p>{section.summary}</p>
              {((guide.slug === "startup-backlinks-domain-rating" &&
                section.id === "directories") ||
                (guide.slug === "submit-product-to-directories" &&
                  section.id === "choose")) && (
                <p>
                  <Link href={DIRECTORIES_PATH}>
                    Compare app submission directories
                  </Link>
                </p>
              )}
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.bullets?.length ? (
                <ul className="guide-bullets">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
          {guide.sources?.length ? (
            <section>
              <Disclosure
                className="guide-references"
                summary={<>References ({guide.sources.length})</>}
              >
                <ul id="sources" tabIndex={-1} className="guide-sources">
                  {guide.sources.map((source) => (
                    <li key={source.url}>
                      <a href={source.url}>{source.title}</a>
                      <p>{source.supports}</p>
                    </li>
                  ))}
                </ul>
              </Disclosure>
            </section>
          ) : null}
          {guide.faqs.length > 0 && (
            <section id="questions" tabIndex={-1}>
              <h2>Frequently asked questions</h2>
              {guide.faqs.map((item) => (
                <Disclosure
                  className="guide-question"
                  key={item.question}
                  summary={item.question}
                >
                  <p>{item.answer}</p>
                </Disclosure>
              ))}
            </section>
          )}
          <footer className="guide-footer">
            <div className="guide-editorial">
              <div className="guide-dates">
                <CalendarDays size={16} aria-hidden="true" />
                {guide.publishedAt ? (
                  <time dateTime={guide.publishedAt}>
                    Published {formatGuideDate(guide.publishedAt)}
                  </time>
                ) : null}
                <time dateTime={guide.updatedAt}>
                  Updated {formatGuideDate(guide.updatedAt)}
                </time>
                {guide.factCheckedAt ? (
                  <time dateTime={guide.factCheckedAt}>
                    Fact-checked {formatGuideDate(guide.factCheckedAt)}
                  </time>
                ) : null}
                {guide.reviewer ? (
                  <span>Reviewed by {guide.reviewer.name}</span>
                ) : null}
              </div>
              <Link href={EDITORIAL_POLICY_PATH}>
                Read our editorial policy
              </Link>
            </div>
            <aside className="guide-launch" aria-label="Product submission">
              <h2>Launch on Shipyard HQ</h2>
              <p>
                Get a public product page and a spot in the weekly launch feed
                for free.
              </p>
              <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                Submit your product <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </aside>
          </footer>
        </article>
        {relatedGuides.length > 0 && (
          <section className="guide-related">
            <h2>Related guides</h2>
            <ul className="guide-cards">
              {relatedGuides.map((related) => (
                <GuideCard key={related.slug} guide={related} heading="h3" />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
