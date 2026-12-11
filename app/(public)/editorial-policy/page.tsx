import Link from "next/link"
import { BadgeCheck, Bookmark, ChartNoAxesColumn, Mail } from "lucide-react"

import { Image } from "@/components/atoms/image"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { buildPageMetadata } from "@/lib/metadata"
import {
  ABOUT_PATH,
  EDITORIAL_POLICY_PATH,
  GUIDES_PATH,
  HOME_PATH,
  LEADERBOARD_GUIDE_PATH,
} from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"

const PAGE_TITLE = "Editorial and Listing Standards"
const PAGE_DESCRIPTION =
  "Who supplies product listings, what Shipyard’s badges and rankings mean, how sponsored placements work, and how to request a correction."

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  canonical: EDITORIAL_POLICY_PATH,
})

const contents = [
  { id: "listings", label: "Listings and guides" },
  { id: "rankings", label: "Badges and rankings" },
  { id: "sponsorship", label: "Sponsorship and pricing" },
  { id: "corrections", label: "Corrections and removals" },
]

function emailLink(subject: string) {
  return `mailto:${siteConfig.adminEmail}?subject=${encodeURIComponent(subject)}`
}

export default function EditorialPolicyPage() {
  return (
    <article className="editorial-policy">
      <CoreStructuredData
        scriptKeyPrefix="editorial-policy"
        webPage={{
          path: EDITORIAL_POLICY_PATH,
          name: PAGE_TITLE,
          description: PAGE_DESCRIPTION,
        }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: PAGE_TITLE, path: EDITORIAL_POLICY_PATH },
          ],
        }}
      />
      <div className="policy-wrap">
        <header className="policy-masthead">
          <div>
            <h1>Editorial and listing standards</h1>
            <p>
              Makers describe their products. Shipyard organizes the directory.
              Here’s how to read a listing, recognize paid placement, and tell
              us when something needs fixing.
            </p>
            <div className="policy-byline">
              <Link href={ABOUT_PATH}>Shipyard HQ Editorial Team</Link>
              <span>
                Policy updated{" "}
                <time dateTime="2026-09-08">September 8, 2026</time>
              </span>
            </div>
          </div>
          <Image
            className="policy-art"
            src="/guides/customer-retention-cohort-analysis.webp"
            alt=""
            width={1024}
            height={506}
            eager
            unoptimized
          />
        </header>

        <div className="policy-layout">
          <nav className="policy-contents" aria-label="Policy contents">
            <p>On this page</p>
            <ul>
              {contents.map(({ id, label }) => (
                <li key={id}>
                  <a href={`#${id}`}>{label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="policy-body">
            <section aria-labelledby="listings">
              <h2 id="listings" tabIndex={-1}>
                Who supplies the details on a listing?
              </h2>
              <p>
                Makers supply or confirm the name, description, screenshots,
                pricing, platforms, and website link. A listing should tell you
                who the product serves and what you can do with it. A product
                still in development should be clearly marked as pre-launch.
              </p>
              <h3>What we review</h3>
              <p>
                Makers must have permission to publish their text and images. We
                may edit formatting, categories, tags, and metadata so readers
                can compare products consistently. We may correct, limit, or
                remove thin, misleading, or copied listings, including
                unsupported customer claims.
              </p>
              <h3>Who writes the guides?</h3>
              <p>
                The Shipyard HQ Editorial Team writes and maintains our founder
                guides and explanatory pages. We check the facts, disclose
                commercial relationships, and review examples against how the
                platform works.
              </p>
              <Link className="policy-link" href={GUIDES_PATH}>
                Read the founder guides
              </Link>
            </section>

            <section aria-labelledby="rankings">
              <h2 id="rankings" tabIndex={-1}>
                What do badges and rankings mean?
              </h2>
              <dl className="policy-signals">
                <div>
                  <dt>
                    <BadgeCheck aria-hidden />
                    Verified
                  </dt>
                  <dd>
                    A verification badge reflects evidence connecting the maker,
                    owner, or profile to the listing. Readers should still
                    assess the product’s quality, security, and suitability for
                    their own use.
                  </dd>
                </div>
                <div>
                  <dt>
                    <Bookmark aria-hidden />
                    Editor’s Pick
                  </dt>
                  <dd>
                    Our editors choose products to highlight. Sponsorship is
                    handled separately from this decision.
                  </dd>
                </div>
                <div>
                  <dt>
                    <ChartNoAxesColumn aria-hidden />
                    Leaderboard rank
                  </dt>
                  <dd>
                    A rank reflects eligible launch activity for the selected
                    period. In Browse, the shortlist depends on your filters,
                    and sorting by newest, trending, or name changes the order.
                  </dd>
                </div>
              </dl>
              <Link className="policy-link" href={LEADERBOARD_GUIDE_PATH}>
                How the leaderboard works
              </Link>
            </section>

            <section aria-labelledby="sponsorship">
              <h2 id="sponsorship" tabIndex={-1}>
                What can sponsors buy?
              </h2>
              <p>
                Paid plans can include priority placement, sponsor cards, and
                partner panels. We label paid visibility and place Carbon Ads in
                dedicated ad spaces. The team makes listing, verification,
                leaderboard, and editorial decisions independently of
                advertising.
              </p>
              <h3>Website links and search</h3>
              <p>
                Free listings link directly to the maker’s website. We mark paid
                website links as sponsored and track referral clicks. Search
                engines decide whether to index or rank a page. Third-party
                tools calculate Domain Rating and Domain Authority. Shipyard
                guarantees no particular traffic, backlink, or ranking outcome.
              </p>
              <p>
                Shipyard operates independently. We disclose affiliations with
                listed products or platforms such as Product Hunt where they
                exist.
              </p>
              <div className="policy-pricing">
                <div>
                  <h3>Sponsorship pricing</h3>
                  <p>
                    Email us with your product URL and the placement you’re
                    interested in.
                  </p>
                </div>
                <a
                  className="policy-button"
                  href={emailLink("Shipyard sponsorship pricing inquiry")}
                >
                  <Mail size={16} aria-hidden />
                  Request sponsorship pricing
                </a>
              </div>
            </section>

            <section aria-labelledby="corrections">
              <h2 id="corrections" tabIndex={-1}>
                How do I report a correction?
              </h2>
              <p>
                Makers can update their own product information. Anyone can
                report an inaccurate detail, broken link, copied material,
                ownership dispute, or undisclosed commercial relationship.
              </p>
              <p>
                Send the page URL, identify the specific issue, and include a
                source we can check. We review the evidence and may update,
                limit, archive, or remove the affected content.
              </p>
              <a
                className="policy-link"
                href={emailLink("Editorial correction request")}
              >
                {siteConfig.adminEmail}
              </a>
            </section>
          </div>
        </div>
      </div>
    </article>
  )
}
