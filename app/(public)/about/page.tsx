import Link from "next/link"
import { BookOpen, ChartNoAxesColumn, Code2, Mail } from "lucide-react"

import { Image } from "@/components/atoms/image"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { BRAND_NAME } from "@/lib/brand"
import { buildPageMetadata } from "@/lib/metadata"
import {
  ABOUT_PATH,
  ANALYTICS_PATH,
  BROWSE_PATH,
  EDITORIAL_POLICY_PATH,
  GUIDES_PATH,
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  PRICING_PATH,
  USERS_PATH,
} from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"

const PAGE_TITLE = `About ${BRAND_NAME}`
const PAGE_DESCRIPTION =
  "Meet the independent software directory behind Shipyard HQ. Learn who writes product listings, how sponsorship works, and how to request a correction."

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  canonical: ABOUT_PATH,
})

export default function AboutPage() {
  return (
    <article className="about-page">
      <CoreStructuredData
        scriptKeyPrefix="about"
        webPage={{
          path: ABOUT_PATH,
          name: PAGE_TITLE,
          description: PAGE_DESCRIPTION,
        }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "About", path: ABOUT_PATH },
          ],
        }}
      />
      <div className="about-wrap">
        <header className="about-hero">
          <div className="about-intro">
            <h1>{PAGE_TITLE}</h1>
            <p className="about-lead">
              An independent directory for software and the people who build it.
            </p>
            <p>
              The Shipyard HQ team runs the directory. Makers tell us what
              they’ve built. We organize their listings so you can find a tool
              by what it does, where it runs, or what it costs.
            </p>
            <div className="about-actions">
              <Link className="about-button" href={BROWSE_PATH}>
                Browse products
              </Link>
              <Link className="about-link" href={USERS_PATH}>
                Meet the makers
              </Link>
            </div>
          </div>
          <Image
            className="about-hero-art"
            src="/guides/submit-product-to-directories.webp"
            width={1024}
            height={506}
            eager
            unoptimized
            alt=""
          />
        </header>

        <section className="about-listings" aria-labelledby="about-listings">
          <div className="about-section-intro">
            <h2 id="about-listings">
              Who decides what goes on a product page?
            </h2>
            <Link className="about-link" href={EDITORIAL_POLICY_PATH}>
              Read our editorial standards
            </Link>
          </div>
          <dl className="about-standards">
            <div>
              <dt>The maker supplies the facts</dt>
              <dd>
                Descriptions, screenshots, pricing, and supported platforms come
                from the people building the product. Makers can submit a free
                listing and update it as their product changes.{" "}
                <Link
                  className="about-link"
                  href={MEMBER_PRODUCTS_ADD_PATH}
                  prefetch={false}
                >
                  Submit a product
                </Link>
              </dd>
            </div>
            <div>
              <dt>Shipyard organizes the directory</dt>
              <dd>
                We maintain categories, review corrections, and choose our
                Editor’s Picks. A verification badge signals a stronger
                connection between a maker and a listing.
              </dd>
            </div>
            <div>
              <dt>Sponsors pay for visibility</dt>
              <dd>
                Paid plans can give a product priority placement or a weekly
                sponsor spot. We label sponsored placements and mark paid
                website links as sponsored. Our editors choose their picks
                independently.{" "}
                <Link className="about-link" href={PRICING_PATH}>
                  See placement options
                </Link>
              </dd>
            </div>
          </dl>
        </section>

        <section className="about-work" aria-labelledby="about-work">
          <h2 id="about-work">Our work in public</h2>
          <div className="about-resources">
            <div>
              <ChartNoAxesColumn aria-hidden />
              <h3>Directory traffic</h3>
              <p>
                See visit trends and which product pages draw attention. Choose
                a reporting period to explore the public Cloudflare data.
              </p>
              <Link className="about-link" href={ANALYTICS_PATH}>
                View public analytics
              </Link>
            </div>
            <div>
              <BookOpen aria-hidden />
              <h3>Founder guides</h3>
              <p>
                The Shipyard HQ Editorial Team writes practical guides for
                launch decisions, from finding early users to measuring what
                happens next.
              </p>
              <Link className="about-link" href={GUIDES_PATH}>
                Read the guides
              </Link>
            </div>
            <div>
              <Code2 aria-hidden />
              <h3>The source code</h3>
              <p>
                The application that powers this directory is public. You can
                inspect the code or open an issue when something breaks.
              </p>
              <a
                className="about-link"
                href="https://github.com/abhi1693/shipyardhq"
              >
                Explore the repository
              </a>
            </div>
          </div>
        </section>

        <section className="about-contact" aria-labelledby="about-contact">
          <div>
            <h2 id="about-contact">Spotted something we should correct?</h2>
            <p>
              Send the page URL, the detail that needs changing, and a source we
              can check. The team reviews the evidence and updates the listing
              when a correction is warranted.
            </p>
          </div>
          <a
            className="about-contact-link"
            href={`mailto:${siteConfig.adminEmail}`}
          >
            <Mail size={18} aria-hidden />
            {siteConfig.adminEmail}
          </a>
        </section>
      </div>
    </article>
  )
}
