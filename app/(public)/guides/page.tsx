import Link from "next/link"
import { GuideSponsorships } from "@/components/templates/public/guides/GuideSponsorships"
import { GuideCard } from "@/components/templates/public/guides/GuideCard"
import { JsonLdScript } from "next-seo"

import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { GUIDES } from "@/lib/guides/catalog"
import { buildPageMetadata } from "@/lib/metadata"
import {
  GUIDES_PATH,
  HOME_PATH,
  EDITORIAL_POLICY_PATH,
  guidePath,
} from "@/lib/routes"
import { resolveSiteUrl } from "@/lib/siteConfig"

const PAGE_TITLE = "Founder Guides to Launching and Growing a Product"
const PAGE_DESCRIPTION =
  "Twelve founder guides on customer discovery, beta testing, SaaS pricing, launch planning, search visibility, and customer retention."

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
            A monthly field guide to finding customers, launching a product, and
            understanding why people come back.
          </p>
        </header>
        <div className="guide-directory-content">
          <section aria-label="Founder guide directory">
            <ul className="guide-cards">
              {GUIDES.map((guide, index) => (
                <GuideCard key={guide.slug} guide={guide} eager={index === 0} />
              ))}
            </ul>
          </section>
          <p className="guide-policy">
            <Link href={EDITORIAL_POLICY_PATH}>
              How we write and fact-check our guides
            </Link>
            .
          </p>
        </div>
        <aside className="guide-right-ads" aria-label="Sponsored placement">
          <GuideSponsorships />
        </aside>
      </div>
    </div>
  )
}
