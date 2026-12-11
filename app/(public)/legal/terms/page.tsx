import Link from "next/link"
import { Mail, ShieldCheck } from "lucide-react"
import { siteConfig } from "@/lib/siteConfig"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { BRAND_NAME } from "@/lib/brand"
import { buildPageMetadata } from "@/lib/metadata"
import {
  HOME_PATH,
  LEGAL_PATH,
  LEGAL_PRIVACY_PATH,
  LEGAL_TERMS_PATH,
} from "@/lib/routes"

const PAGE_TITLE = "Terms of Service"

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: `Review the terms and conditions for using ${BRAND_NAME}.`,
  canonical: LEGAL_TERMS_PATH,
})

const topics = [
  ["accounts", "Accounts and eligibility"],
  ["payments", "Payments and perks"],
  ["content", "Content and acceptable use"],
  ["automation", "AI and intellectual property"],
  ["termination", "Termination and liability"],
  ["disputes", "Disputes and changes"],
  ["contact", "Contact Shipyard"],
] as const

export default function TermsOfServicePage() {
  return (
    <article className="policy-document terms-document">
      <CoreStructuredData
        scriptKeyPrefix="terms"
        webPage={{ path: LEGAL_TERMS_PATH, name: PAGE_TITLE }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: "Legal", path: LEGAL_PATH },
            { name: PAGE_TITLE, path: LEGAL_TERMS_PATH },
          ],
        }}
      />
      <div className="policy-wrap">
        <header className="policy-masthead">
          <div>
            <h1>Terms of service</h1>
            <p>
              The rules for using Shipyard, publishing a product, and buying a
              plan or placement.
            </p>
            <div className="policy-byline">
              <span>
                Updated <time dateTime="2025-10-09">October 9, 2025</time>
              </span>
            </div>
          </div>
          <nav className="policy-shortcuts" aria-label="Related information">
            <Link href={LEGAL_PRIVACY_PATH}>
              <ShieldCheck aria-hidden />
              Read the privacy policy
            </Link>
            <a href={`mailto:${siteConfig.adminEmail}`}>
              <Mail aria-hidden />
              Ask about these terms
            </a>
          </nav>
        </header>
        <div className="policy-layout">
          <nav className="policy-contents" aria-label="Terms contents">
            <p>In these terms</p>
            <ul>
              {topics.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`}>{label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="policy-body">
            <section aria-label="Agreement">
              <p>
                These Terms of Service (the &quot;Terms&quot;) apply to your
                access to and use of the {BRAND_NAME} website, applications,
                APIs, and related services (collectively, the
                &quot;Service&quot;). By creating an account or using the
                Service you agree to these Terms and our{" "}
                <Link href={LEGAL_PRIVACY_PATH}>Privacy Policy</Link>. If you
                are using the Service on behalf of an organization, you
                represent that you have authority to bind that organization; in
                that case, &quot;you&quot; and &quot;your&quot; refer to both
                the organization and each individual who accesses the Service on
                its behalf.
              </p>
            </section>
            <section aria-labelledby="accounts">
              <h2 id="accounts">1. Eligibility and Accounts</h2>
              <ul>
                <li>
                  You must be at least 18 years old (or the age of majority
                  where you live) to use the Service. Registration requires
                  accurate information and an active email address routed
                  through our identity provider, Clerk.
                </li>
                <li>
                  You are responsible for all activity under your account,
                  safeguarding credentials, and ensuring any authorized users
                  comply with these Terms.
                </li>
                <li>
                  We may suspend or terminate accounts, reclaim usernames, or
                  disable access if we detect misuse, inactivity, or violations
                  of these Terms.
                </li>
              </ul>
            </section>
            <section aria-labelledby="service">
              <h2 id="service">2. The {BRAND_NAME} Service</h2>
              <ul>
                <li>
                  {BRAND_NAME} provides a product discovery marketplace, maker
                  dashboards, and related tools that help you launch and promote
                  products.
                </li>
                <li>
                  Features may include product submissions, leaderboard
                  placements, automated insights, AI-assisted content, and
                  third-party integrations such as social sharing.
                </li>
                <li>
                  We may update or discontinue any feature, and we reserve the
                  right to impose limits or require eligibility (for example,
                  paid plans for advanced analytics or placements).
                </li>
                <li>
                  Analytics and insight features rely on aggregated data and may
                  be delayed or estimated. They are provided for informational
                  purposes only and should not be relied upon for legal or
                  financial decision-making.
                </li>
              </ul>
            </section>
            <section aria-labelledby="payments">
              <h2 id="payments">3. Plans, Payments, and Taxes</h2>
              <ul>
                <li>
                  Certain features (including featured placements, advanced
                  analytics) require payment. Prices, currency, and billing
                  cadence are shown at checkout and may change from time to
                  time.
                </li>
                <li>
                  Payments are processed by Dodo Payments on our behalf. By
                  submitting a purchase you authorize Dodo to charge the payment
                  method you provide and to share transaction metadata with us
                  so we can provision features.
                </li>
                <li>
                  Fees are due immediately and, unless stated otherwise, are
                  non-refundable. We may issue refunds only where required by
                  law.
                </li>
                <li>
                  You are responsible for any taxes, duties, or levies
                  associated with your purchase, except for taxes on{" "}
                  {BRAND_NAME}&apos;s income.
                </li>
                <li>
                  We may suspend or revoke access to paid features for
                  non-payment, disputed charges, or suspected fraud.
                </li>
              </ul>
            </section>
            <section aria-labelledby="perks">
              <h2 id="perks">4. Plans and Perks</h2>
              <ul>
                <li>
                  {BRAND_NAME} may offer paid plans, promotional placements,
                  feature unlocks, or limited-time benefits for eligible
                  products.
                </li>
                <li>
                  Perks have no cash value, are not transferable, and may expire
                  or be revoked at our discretion if we detect misuse,
                  non-payment, or ineligibility.
                </li>
                <li>
                  We may change plan rules, costs, or availability without
                  notice. Some perks require an associated product or schedule;
                  failure to meet prerequisites can forfeit the benefit.
                </li>
              </ul>
            </section>
            <section aria-labelledby="content">
              <h2 id="content">5. User Content and License</h2>
              <ul>
                <li>
                  You retain ownership of content you submit, including product
                  listings, media assets, reviews, feedback, and campaign data.
                </li>
                <li>
                  You grant {BRAND_NAME} a worldwide, non-exclusive,
                  royalty-free, sublicensable, transferable license to host,
                  reproduce, modify for formatting, distribute, publicly
                  display, and otherwise use that content to operate and promote
                  the Service.
                </li>
                <li>
                  You represent that your submissions are accurate, lawful, and
                  do not infringe third-party rights. You are responsible for
                  securing permissions (for example, from licensors) before
                  sharing content.
                </li>
                <li>
                  We may remove or decline to publish content that violates
                  these Terms or our policies.
                </li>
              </ul>
            </section>
            <section aria-labelledby="acceptable-use">
              <h2 id="acceptable-use">6. Acceptable Use</h2>
              <p>
                You may not use the Service in any manner that violates law,
                interferes with others, or harms our community. Prohibited
                conduct includes:
              </p>
              <ul>
                <li>
                  Posting or promoting unlawful, deceptive, defamatory, obscene,
                  hateful, or discriminatory content.
                </li>
                <li>
                  Advertising or facilitating regulated or high-risk activities
                  (including gambling, escort services, weapons sales, or
                  illicit substances) without our prior written consent.
                </li>
                <li>
                  Attempting to bypass security, scrape or harvest data without
                  permission, or reverse engineer protected portions of the
                  Service.
                </li>
                <li>
                  Submitting malware, exploits, or content that overloads or
                  interferes with the Service.
                </li>
                <li>
                  Misrepresenting your affiliation, fraudulently manipulating
                  rankings, or falsifying traffic events or reviews.
                </li>
              </ul>
              <p>
                We reserve the right to investigate and take appropriate action,
                including removing content, suspending accounts, revoking
                access, or contacting authorities.
              </p>
            </section>
            <section aria-labelledby="automation">
              <h2 id="automation">7. AI and Automation Features</h2>
              <ul>
                <li>
                  Certain features use third-party AI models (currently OpenAI)
                  to draft product copy, analytics narratives, outreach
                  messaging, or similar content. Prompts may include product
                  metadata or aggregated usage statistics.
                </li>
                <li>
                  AI outputs can be inaccurate or incomplete. You are solely
                  responsible for reviewing, editing, and ensuring any
                  AI-generated content you publish complies with law and these
                  Terms.
                </li>
                <li>
                  You may not use {BRAND_NAME}&apos;s automation to violate
                  third-party terms (for example, social platform rules or
                  anti-spam laws).
                </li>
              </ul>
            </section>
            <section aria-labelledby="intellectual-property">
              <h2 id="intellectual-property">8. Intellectual Property</h2>
              <ul>
                <li>
                  {BRAND_NAME}, our logos, trademarks, code, and original
                  content are owned by us or our licensors and are protected by
                  intellectual property laws. Except for the rights expressly
                  granted to you herein, we reserve all rights.
                </li>
                <li>
                  You may not copy, modify, distribute, sell, or lease any part
                  of the Service without our prior written consent.
                </li>
              </ul>
            </section>
            <section aria-labelledby="feedback">
              <h2 id="feedback">9. Feedback and Beta Features</h2>
              <ul>
                <li>
                  If you provide feedback or ideas, you grant us a perpetual,
                  worldwide license to use that feedback without compensation.
                </li>
                <li>
                  Beta or pre-release features may be labeled as such and are
                  provided &quot;as is&quot; for evaluation. We may discontinue
                  them at any time and make no commitments about launch timing
                  or support.
                </li>
              </ul>
            </section>
            <section aria-labelledby="third-parties">
              <h2 id="third-parties">10. Third-Party Services</h2>
              <p>
                The Service may link to third-party websites or integrate with
                vendors such as Clerk, Dodo Payments, OpenAI, or social
                networks. Your use of those services is subject to their own
                terms and privacy policies. We do not control and are not
                responsible for third-party services.
              </p>
            </section>
            <section aria-labelledby="termination">
              <h2 id="termination">11. Termination and Suspension</h2>
              <ul>
                <li>
                  You may close your account at any time. Some content may
                  remain visible if it has been shared with others or is needed
                  for legal or operational reasons.
                </li>
                <li>
                  We may suspend or terminate access immediately for violation
                  of these Terms, suspected fraud, non-payment, or to protect
                  the Service or other users. We will make reasonable efforts to
                  contact you unless prohibited by law or security concerns.
                </li>
                <li>
                  Upon termination, sections that by nature should survive
                  (including payment obligations, content licenses, disclaimers,
                  limitations of liability, and indemnities) will remain in
                  effect.
                </li>
              </ul>
            </section>
            <section aria-labelledby="warranties">
              <h2 id="warranties">12. Disclaimer of Warranties</h2>
              <p>
                THE SERVICE IS PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS
                AVAILABLE&quot; BASIS. TO THE FULLEST EXTENT PERMITTED BY LAW,
                WE DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING
                WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE,
                TITLE, NON-INFRINGEMENT, AND ANY WARRANTIES ARISING OUT OF
                COURSE OF DEALING OR USAGE OF TRADE. WE DO NOT WARRANT THAT THE
                SERVICE WILL BE UNINTERRUPTED, SECURE, OR ERROR-FREE, OR THAT
                CONTENT WILL BE ACCURATE OR RELIABLE.
              </p>
            </section>
            <section aria-labelledby="liability">
              <h2 id="liability">13. Limitation of Liability</h2>
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY LAW,{" "}
                {BRAND_NAME.toUpperCase()}, ITS AFFILIATES, AND THEIR RESPECTIVE
                DIRECTORS, OFFICERS, EMPLOYEES, AND AGENTS WILL NOT BE LIABLE
                FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY,
                OR PUNITIVE DAMAGES, INCLUDING LOSS OF PROFITS, REVENUE, DATA,
                GOODWILL, OR BUSINESS INTERRUPTION. OUR AGGREGATE LIABILITY FOR
                ALL CLAIMS RELATING TO THE SERVICE WILL NOT EXCEED THE GREATER
                OF (A) THE AMOUNT YOU PAID US FOR ACCESS TO THE SERVICE IN THE
                12 MONTHS BEFORE THE EVENT GIVING RISE TO LIABILITY OR (B) USD
                $100. SOME JURISDICTIONS DO NOT ALLOW CERTAIN LIMITATIONS, SO
                SOME OF THE ABOVE MAY NOT APPLY TO YOU.
              </p>
            </section>
            <section aria-labelledby="indemnification">
              <h2 id="indemnification">14. Indemnification</h2>
              <p>
                You agree to indemnify, defend, and hold harmless {BRAND_NAME}{" "}
                and its affiliates, officers, directors, employees, and agents
                from and against any claims, liabilities, damages, losses, and
                expenses, including reasonable legal fees, arising from or
                relating to your content, your use of the Service, or your
                violation of these Terms or applicable law.
              </p>
            </section>
            <section aria-labelledby="disputes">
              <h2 id="disputes">15. Governing Law and Dispute Resolution</h2>
              <p>
                These Terms are governed by the laws of the State of Delaware,
                United States, without regard to conflict of law rules. You
                agree to the exclusive jurisdiction and venue of the state and
                federal courts located in Delaware for any dispute that is not
                subject to mandatory arbitration or cannot be resolved
                informally.
              </p>
            </section>
            <section aria-labelledby="changes">
              <h2 id="changes">16. Changes to These Terms</h2>
              <p>
                We may modify these Terms at any time. If we make material
                changes, we will provide notice (for example, by email or by
                updating the date at the top of this page). Your continued use
                of the Service after the changes become effective constitutes
                acceptance of the revised Terms.
              </p>
            </section>
            <section aria-labelledby="contact">
              <h2 id="contact">17. Contact</h2>
              <p>
                Questions about these Terms? Email{" "}
                <a href="mailto:support@shipyardhq.dev">
                  support@shipyardhq.dev
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </article>
  )
}
