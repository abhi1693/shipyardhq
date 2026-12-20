import { Suspense } from "react"
import { connection } from "next/server"
import {
  ArrowUpRight,
  Check,
  ChartNoAxesCombined,
  MousePointerClick,
  ShoppingBag,
  Anchor,
} from "lucide-react"
import { Disclosure } from "@/components/atoms/disclosure"
import { GuideCover } from "@/components/atoms/guide-cover"
import { Skeleton } from "@/components/atoms/skeleton"
import { buildPageMetadata } from "@/lib/metadata"
import { audience } from "@/lib/server/commerce/audience"
import { catalog } from "@/lib/server/commerce/ledger"
import { isAd, titles } from "@/lib/commerce/catalog"
import {
  AddToCart,
  Placements,
  FeedExample,
  CampaignCallToAction,
  ExplorePlacements,
  FounderServices,
} from "./shop"
import "../commerce.css"

export const metadata = buildPageMetadata({
  title: "Advertise on Shipyard HQ",
  canonical: "/advertise",
  description:
    "Show your product to founders and developers comparing tools on Shipyard HQ. Explore fixed-price placements, founder articles and directory submissions.",
})

const questions = [
  [
    "Can I still launch for free?",
    "Yes. Launches and relaunches are free. Ads don’t affect votes, rankings or editorial decisions.",
  ],
  [
    "Can I promote several products?",
    "Yes. Change quantities in your cart and check out once. You can split purchases across your published products, even ones you launch later. Unused purchases don’t expire.",
  ],
  [
    "When will my ad run?",
    "After payment, choose a product and an available start date. We hold the placement while the team reviews your ad. You can cancel before it starts. Cancelled and declined placements go back into your account.",
  ],
  [
    "How do I track results?",
    "Your campaign report shows views, clicks and click-through rate. The price covers the full run. We don’t bill per impression or guarantee a particular number of visitors.",
  ],
  [
    "How are articles written?",
    "We research the topic and ask about decisions, results and lessons only you can share. AI helps draft the article. You can edit it before and after publication. Every revision goes through review, and we label paid stories as sponsored. You can publish one new article per product every seven days.",
  ],
  [
    "Are directory listings guaranteed?",
    "No. You approve eligible directories before our team submits your product. Each directory makes its own decision. We return unused submissions to your balance when we can’t submit. You can also build a directory list and submit it yourself for free.",
  ],
]
const steps = [
  [
    ShoppingBag,
    "Build your cart",
    "Choose one service or mix several. Set quantities in the cart and pay once.",
  ],
  [
    MousePointerClick,
    "Pick a product later",
    "Choose a product when you’re ready to book a date or start a brief.",
  ],
  [
    ChartNoAxesCombined,
    "Follow the results",
    "Check ad views and clicks, edit a draft or track a submission.",
  ],
] as const

export default function Advertise() {
  return (
    <div className="advertise">
      <div className="ad-opening ad-view">
        <header className="ad-hero">
          <div className="ad-contours" aria-hidden />
          <div className="ad-width ad-hero-grid">
            <div className="ad-intro">
              <div className="ad-eyebrow">
                <Anchor aria-hidden size={16} />
                Advertise on Shipyard HQ
              </div>
              <h1>
                Get noticed where builders <em>find tools.</em>
              </h1>
              <p>
                Reach founders and developers comparing tools for their next
                project.
              </p>
              <div className="ad-actions">
                <ExplorePlacements />
                <a className="ad-how-link" href="#how-it-works">
                  How it works
                </a>
              </div>
              <ul className="ad-promise">
                {["Fixed prices", "No subscriptions", "Free to launch"].map(
                  (text) => (
                    <li key={text}>
                      <Check aria-hidden size={16} />
                      {text}
                    </li>
                  ),
                )}
              </ul>
            </div>
            <figure className="ad-flagship">
              <FeedExample />
              <figcaption>
                Premium billboard <span aria-hidden>·</span> Example homepage
                placement
              </figcaption>
            </figure>
          </div>
        </header>
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          <Evidence />
        </Suspense>
      </div>
      <Suspense fallback={<Skeleton className="ad-view w-full" />}>
        <Services />
      </Suspense>
      <div className="ad-ending ad-view" id="how-it-works">
        <section className="ad-steps">
          <div className="ad-width ad-section">
            <div className="ad-section-heading">
              <div>
                <div className="ad-eyebrow">From cart to campaign</div>
                <h2>How it works</h2>
              </div>
              <p>
                Use your purchases across different products, now or later.
                Unused purchases never expire.
              </p>
            </div>
            <ol>
              {steps.map(([Icon, title, description], i) => (
                <li key={title}>
                  <div>
                    <span>0{i + 1}</span>
                    <Icon aria-hidden size={21} />
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <div className="ad-footer-group">
          <section className="ad-width ad-faq" id="faq">
            <div className="ad-section">
              <div>
                <div className="ad-eyebrow">Before you buy</div>
                <h2>Common questions</h2>
                <a
                  href="mailto:support@shipyardhq.dev?subject=Advertising%20on%20Shipyard%20HQ"
                  className="ad-how-link"
                >
                  Ask the team <ArrowUpRight size={16} aria-hidden />
                </a>
              </div>
              <div>
                {questions.map(([q, a], index) => (
                  <Disclosure key={q} open={index === 0} summary={q}>
                    <p>{a}</p>
                  </Disclosure>
                ))}
              </div>
            </div>
          </section>
          <CampaignCallToAction />
        </div>
      </div>
    </div>
  )
}

async function Evidence() {
  const { products, categories, traffic, directories } = await audience()
  const stats = [
    ...(traffic?.visits
      ? [
          {
            count: traffic.visits,
            label: "Sitewide visits",
            period: traffic.period,
          },
        ]
      : []),
    { count: products, label: "Listed products" },
    { count: categories, label: "Product categories" },
    { count: directories, label: "Directories" },
  ].filter((s) => s.count > 0)
  if (!stats.length) return null
  return (
    <section className="ad-proof">
      <div className="ad-width">
        <h2>Shipyard at a glance</h2>
        <dl>
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt>{stat.label}</dt>
              <dd>{stat.count.toLocaleString("en-US")}</dd>
              {"period" in stat && <small>{stat.period}</small>}
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

async function Services() {
  await connection()
  const offers = await catalog()
  return (
    <>
      <section className="ad-width ad-section ad-view" id="placements">
        <div className="ad-section-heading">
          <div>
            <div className="ad-eyebrow">Paid placements</div>
            <h2>Your ad on Shipyard.</h2>
          </div>
          <p>
            Take the only billboard in the launch feed or reach a smaller
            audience looking for a specific kind of tool.
          </p>
        </div>
        <Placements offers={offers.filter((o) => isAd(o.sku))} />
      </section>
      <section className="ad-services ad-view" id="services">
        <div className="ad-width ad-section">
          <div className="ad-section-heading">
            <div>
              <div className="ad-eyebrow">Founder services</div>
              <h2>Give your launch a longer life.</h2>
            </div>
            <p>
              Share the decisions behind your product or get it in front of
              people who browse other directories.
            </p>
          </div>
          <FounderServices offers={offers.filter((o) => !isAd(o.sku))}>
            {offers.map((offer) => {
              if (offer.sku !== "article" && offer.sku !== "directories")
                return null
              const article = offer.sku === "article"
              return (
                <article key={offer.sku} id={offer.sku}>
                  <GuideCover
                    src={
                      article
                        ? "/guides/customer-discovery-interviews.webp"
                        : "/guides/submit-product-to-directories.webp"
                    }
                    sizes="(max-width:760px) 100vw, 48vw"
                  />
                  <div>
                    <h3>{titles[offer.sku]}</h3>
                    <p>
                      {article
                        ? "Turn a short interview about your product into a researched story for the Shipyard blog."
                        : "Approve a list of directories that fit your product. Our team handles each submission."}
                    </p>
                    <ul>
                      {(article
                        ? [
                            "2,500–3,000 words in your voice",
                            "An AI draft you can edit before review",
                            "One article per product each week",
                          ]
                        : [
                            "Split submissions across products",
                            "Track progress and view receipts",
                            "Keep unused submissions for later",
                          ]
                      ).map((text) => (
                        <li key={text}>
                          <Check size={17} aria-hidden />
                          {text}
                        </li>
                      ))}
                    </ul>
                    <AddToCart offer={offer} />
                  </div>
                </article>
              )
            })}
          </FounderServices>
        </div>
      </section>
    </>
  )
}
