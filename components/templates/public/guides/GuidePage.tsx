import { Radio } from "@/components/atoms/radio"
import { Disclosure } from "@/components/atoms/disclosure"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import type { ReactNode } from "react"
import { GuideCover } from "@/components/atoms/guide-cover"
import Link from "next/link"
import { JsonLdScript } from "next-seo"

import { GuideCard } from "./GuideCard"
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
          <a href="#sources">Sources and evidence</a>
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
              <CarbonAd pathname={path} />
            </div>
          </div>
        </div>
        <article className="guide-prose" aria-label={guide.title}>
          <fieldset className="guide-reading-mode">
            <legend className="sr-only">Reading length</legend>
            <label>
              <Radio
                name={`reading-length-${guide.slug}`}
                value="quick"
                defaultChecked
              />
              <span>Quick read · {guide.quickReadingMinutes} min</span>
            </label>
            <label>
              <Radio name={`reading-length-${guide.slug}`} value="full" />
              <span>Full guide · {guide.readingMinutes} min</span>
            </label>
          </fieldset>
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
              <div className="guide-section-detail">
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
              </div>
            </section>
          ))}
          {guide.sources?.length ? (
            <section id="sources" tabIndex={-1}>
              <Disclosure
                className="guide-references"
                summary={<>Sources and evidence ({guide.sources.length})</>}
              >
                <ul className="guide-sources">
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
          <div className="guide-dates">
            {" "}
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
          <p className="guide-policy">
            <Link href={EDITORIAL_POLICY_PATH}>Read our editorial policy</Link>
            <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
              Submit your product
            </Link>
          </p>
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
        <aside className="guide-right-ads" aria-label="Sponsored placement">
          {sponsorships}
        </aside>
      </div>
    </div>
  )
}
