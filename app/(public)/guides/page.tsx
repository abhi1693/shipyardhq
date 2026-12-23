import { Fragment } from "react"
import { PromotedListing } from "@/components/organisms/PromotedListing"
import { GuideCard } from "@/components/templates/public/guides/GuideCard"
import { JsonLdScript } from "next-seo"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { GUIDES } from "@/lib/guides/catalog"
import { buildPageMetadata } from "@/lib/metadata"
import { GUIDES_PATH, HOME_PATH, guidePath } from "@/lib/routes"
import { resolveSiteUrl } from "@/lib/siteConfig"

const PAGE_TITLE = "Founder Guides to Launching and Growing a Product"
const PAGE_DESCRIPTION =
  "Explore founder guides on customer interviews, SaaS pricing, product launches, search visibility and retention. Choose a starting point for your stage."

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  canonical: GUIDES_PATH,
})

export default function GuidesPage() {
  const siteUrl = resolveSiteUrl()
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    numberOfItems: GUIDES.length,
    itemListElement: GUIDES.map((guide, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: guide.title,
      url: `${siteUrl}${guidePath(guide.slug)}`,
    })),
  }

  return (
    <div className="guides-surface">
      <CoreStructuredData
        scriptKeyPrefix="guides"
        webPage={{
          path: GUIDES_PATH,
          name: PAGE_TITLE,
          description: PAGE_DESCRIPTION,
        }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "Guides", path: GUIDES_PATH },
          ],
        }}
      />
      <JsonLdScript data={itemList} scriptKey="guides-item-list" />

      <div className="guide-library">
        <header className="guide-library-intro">
          <h1>Founder guides</h1>
          <p>
            Practical guides for founders, from the first customer interview to
            the first repeat customer.
          </p>
        </header>
        <div className="guide-directory-content">
          <section aria-label="Founder guide directory">
            <ul className="guide-cards">
              {GUIDES.map((guide, index) => (
                <Fragment key={guide.slug}>
                  <GuideCard
                    guide={guide}
                    eager={index < 2}
                    sizes="(max-width: 575px) 90vw, (max-width: 849px) 45vw, (max-width: 1139px) 30vw, 24vw"
                  />
                  {index === 2 && <PromotedListing asListItem />}
                </Fragment>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
