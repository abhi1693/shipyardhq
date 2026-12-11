import { Mail, SlidersHorizontal } from "lucide-react"

import { PixelPreference } from "@/components/analytics/OpenAiAdsPixel"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { buildPageMetadata } from "@/lib/metadata"
import { HOME_PATH, LEGAL_PATH, LEGAL_PRIVACY_PATH } from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"
import "./privacy.css"

const PAGE_TITLE = "Privacy Policy"
const description =
  "Find out what Shipyard HQ collects when you browse, list a product, or use a tool. Manage ad measurement and request a copy or deletion of your data."
const contactLink = `mailto:${siteConfig.adminEmail}?subject=Shipyard%20privacy%20request`

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description,
  canonical: LEGAL_PRIVACY_PATH,
})

const sections = [
  ["information", "Accounts and listings"],
  ["cookies", "Cookies, analytics and ads"],
  ["tools", "Tools and AI"],
  ["sharing", "Use and disclosure"],
  ["retention", "Storage and security"],
  ["contact", "Your rights and contact"],
] as const

export default function PrivacyPolicyPage() {
  return (
    <article className="policy-document privacy-policy">
      <CoreStructuredData
        scriptKeyPrefix="privacy"
        webPage={{ path: LEGAL_PRIVACY_PATH, name: PAGE_TITLE, description }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "Legal", path: LEGAL_PATH },
            { name: PAGE_TITLE, path: LEGAL_PRIVACY_PATH },
          ],
        }}
      />
      <div className="policy-wrap">
        <header className="policy-masthead">
          <div>
            <h1>Privacy policy</h1>
            <p>
              What happens to your information when you browse Shipyard, publish
              a product, or run a tool, and how to ask us to change or delete
              it.
            </p>
            <div className="policy-byline">
              <span>
                Updated <time dateTime="2026-12-12">December 12, 2026</time>
              </span>
            </div>
          </div>
          <nav className="policy-shortcuts" aria-label="Privacy shortcuts">
            <a href="#cookies">
              <SlidersHorizontal aria-hidden />
              Review tracking choices
            </a>
            <a href={contactLink}>
              <Mail aria-hidden />
              Email a privacy request
            </a>
          </nav>
        </header>
        <div className="policy-layout">
          <nav className="policy-contents" aria-label="Privacy policy contents">
            <p>In this policy</p>
            <ul>
              {sections.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`}>{label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="policy-body">
            <section aria-labelledby="information">
              <h2 id="information">Accounts and listings</h2>
              <dl className="policy-signals">
                <div>
                  <dt>Your account</dt>
                  <dd>
                    Clerk provides the name, email address, profile photo, and
                    sign-in information associated with your account. You can
                    also give us a role and onboarding preferences.
                  </dd>
                </div>
                <div>
                  <dt>What you publish</dt>
                  <dd>
                    Your maker profile, published listings, reviews, and public
                    rankings are visible to visitors and search engines. A
                    listing can include your product name, website, pricing,
                    screenshots, and description.
                  </dd>
                </div>
                <div>
                  <dt>Working with Shipyard</dt>
                  <dd>
                    We store drafts, uploaded media, and campaign notes so you
                    can work on a launch. If you send feedback, answer a survey,
                    or contact support, we receive what you send.
                  </dd>
                </div>
                <div>
                  <dt>Purchases</dt>
                  <dd>
                    Dodo Payments handles payment details. Shipyard receives
                    checkout confirmations, amounts, and plan or subscription
                    status to provide the features you bought. Full card numbers
                    stay with the payment provider.
                  </dd>
                </div>
              </dl>
            </section>

            <section aria-labelledby="cookies">
              <h2 id="cookies">Cookies, analytics and ads</h2>
              <p>
                Shipyard and Clerk use browser storage and cookies to keep you
                signed in and remember settings. You can clear or restrict
                cookies in your browser. Blocking essential cookies can
                interrupt sign-in.
              </p>
              <div className="privacy-preference">
                <h3>ChatGPT Ads measurement</h3>
                {process.env.NEXT_PUBLIC_OPENAI_ADS_PIXEL_ID?.trim() ? (
                  <PixelPreference />
                ) : (
                  <p>ChatGPT Ads measurement is currently off on this site.</p>
                )}
              </div>
              <h3>Site traffic and Google Analytics</h3>
              <p>
                Cloudflare processes network requests, including IP addresses,
                to deliver and protect the site. We use traffic summaries to
                understand which pages people visit, where traffic comes from,
                and which devices and browsers reach Shipyard. Our public
                analytics page shows rounded figures and trends.
              </p>
              <p>
                When enabled, Google Analytics receives browser events such as
                page views and interactions with search results or placements.
                Google may use cookies and device information to measure this
                activity.{" "}
                <a href="https://policies.google.com/technologies/partner-sites">
                  How Google uses data from partner sites
                </a>
                .
              </p>
              <h3>Carbon Ads and sponsorships</h3>
              <p>
                On pages with a Carbon placement, your browser connects to
                BuySellAds. It may receive your IP address, browser and device
                details, page context, and ad interactions, and use cookies or
                pixels to deliver and measure ads. Shipyard also sells its own
                sponsored placements separately.{" "}
                <a href="https://www.buysellads.com/privacy">
                  BuySellAds privacy policy
                </a>
                .
              </p>
            </section>

            <section aria-labelledby="tools">
              <h2 id="tools">Tools and AI</h2>
              <h3>Image tools and URL checks</h3>
              <p>
                When you compress or resize an image in our free tools, the
                image stays on your device. When you run a URL audit, Shipyard
                fetches the public page you enter. For a PageSpeed check we also
                send the URL to Google PageSpeed Insights.
              </p>
              <h3>Product autofill and discovery chat</h3>
              <p>
                If you ask Shipyard to draft a listing, we send relevant content
                from your product website and the instructions you enter to
                OpenAI. You can review and edit the result before publishing. We
                do not authorize OpenAI to train on these prompts or outputs.{" "}
                <a href="https://developers.openai.com/api/docs/guides/your-data">
                  OpenAI’s API data controls
                </a>
                .
              </p>
              <p>
                Discovery chat sends your question and earlier messages in the
                conversation to our Cloudflare-powered search service to find
                relevant products and answer follow-up questions. We use a
                hashed IP identifier to limit guest requests.
              </p>
            </section>

            <section aria-labelledby="sharing">
              <h2 id="sharing">Use and disclosure</h2>
              <p>
                We use your information to run the directory, publish what you
                submit, deliver purchases, answer requests, and improve the
                service. Providers that support hosting, file storage, email,
                identity, payments, analytics, advertising, or AI receive
                information needed for their work. We do not sell personal
                information.
              </p>
              <p>
                We may disclose information to comply with lawful requests,
                investigate fraud or abuse, enforce our terms, or protect people
                and the service. Information may also be disclosed during a
                merger, financing, acquisition, or sale of assets.
              </p>
              <h3>Legal bases in the EEA and UK</h3>
              <p>
                We rely on our contract with you to provide your account and
                purchases, and on legitimate interests to secure and improve
                Shipyard. Where required, we rely on consent for activities such
                as marketing or optional AI processing. We also process
                information to meet legal obligations, including recordkeeping.
              </p>
            </section>

            <section aria-labelledby="retention">
              <h2 id="retention">Storage and security</h2>
              <p>
                We keep information for as long as needed for the purposes
                above, then delete or de-identify it. Some billing, security, or
                legal records may need to be kept after you close an account.
              </p>
              <p>
                We use HTTPS, account access controls, and restricted staff and
                contractor access. Diagnostic logs, error reports, and
                performance measurements help us investigate problems. If you
                suspect your information has been exposed,{" "}
                <a href={contactLink}>contact us</a>.
              </p>
              <p>
                Shipyard operates from the United States. We and our providers
                may process information in the US and other countries where they
                operate. We use safeguards such as contractual data protection
                terms for international transfers.
              </p>
            </section>

            <section aria-labelledby="contact">
              <h2 id="contact">Your rights and contact</h2>
              <p>
                You can update your profile in account settings. To request a
                copy of your data, a correction, an export, or deletion, email{" "}
                <a href={contactLink}>{siteConfig.adminEmail}</a>. Tell us which
                account or listing your request concerns.
              </p>
              <p>
                Depending on where you live, you may also object to processing,
                ask us to restrict it, withdraw consent, or complain to your
                local data protection authority. To stop marketing emails, use
                the unsubscribe link in the message or email us.
              </p>
              <h3>Children’s privacy</h3>
              <p>
                Shipyard is intended for people aged 18 and over. If we learn
                that someone under 18 has provided personal information, we will
                delete it. A parent or guardian can report this using the same
                email address.
              </p>
              <h3>Policy changes</h3>
              <p>
                When this policy changes, we update the date at the top. For
                material changes we also provide additional notice where
                appropriate.
              </p>
            </section>
          </div>
        </div>
      </div>
    </article>
  )
}
