import Link from "next/link"
import { JsonLdScript } from "next-seo"
import { LayoutGrid, PanelsTopLeft, Tags, Layers } from "lucide-react"

import { PRICING_FAQS } from "@/components/templates/public/pricing/page-content"
import { PricingTable } from "@/components/organisms/PricingTable"
import { Button } from "@/components/atoms/button"
import { getPublicPlans } from "@/actions/public/plans/actions"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/atoms/accordion"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { buildFaqStructuredData } from "@/lib/seo/faq"
import { buildPageMetadata } from "@/lib/metadata"
import {
  HOME_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  MEMBER_PRODUCTS_PATH,
  PRICING_PATH,
} from "@/lib/routes"
import {
  CATEGORY_SPONSOR_PLAN_SLUG,
  TAG_SPONSOR_PLAN_SLUG,
  isStandalonePlacementPlan,
} from "@/lib/constants"
import {
  getCategorySponsorOffer,
  getTagSponsorOffer,
  getFeaturedPartnerOffers,
  getWeeklySponsorOffer,
  getDiscountedPriceCents,
  selectPricingOfferPlans,
} from "@/lib/pricing/offer"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { BRAND_NAME } from "@/lib/brand"

const PAGE_TITLE = "Pricing"
export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: `Transparent pricing to list, launch, promote, and measure your product on ${BRAND_NAME}.`,
  canonical: PRICING_PATH,
})

type PricingSchemaPlan = Awaited<ReturnType<typeof getPublicPlans>>[number]

function buildPricingStructuredData(plans: PricingSchemaPlan[]) {
  const siteUrl = resolveSiteUrl()
  const pricingUrl = `${siteUrl}${PRICING_PATH}`
  const startUrl = `${siteUrl}${MEMBER_PRODUCTS_ADD_PATH}`
  const normalizedPlans: PricingSchemaPlan[] = plans.length
    ? plans
    : [
        {
          id: "free-listing",
          slug: "free-listing",
          name: "Free listing",
          description: `List your product on ${BRAND_NAME} with a public launch page and starter analytics.`,
          type: "one_time_price",
          price: 0,
          discount: null,
          boostForDays: 0,
          isDefault: true,
          externalId: null,
          paymentFrequencyCount: undefined,
          paymentFrequencyInterval: undefined,
          subscriptionPeriodCount: undefined,
          subscriptionPeriodInterval: undefined,
          priceSuffix: undefined,
          productCount: 0,
          features: [],
        },
      ]

  const offerNodes = normalizedPlans.map((plan, index) => {
    const discountedCents = getDiscountedPriceCents(plan)
    const planUrl = `${pricingUrl}#${isStandalonePlacementPlan(plan.slug) ? plan.slug : "plans"}`

    return {
      "@type": "Offer",
      "@id": `${pricingUrl}#offer-${plan.slug || index + 1}`,
      name: plan.name,
      description:
        plan.description ||
        `${plan.name} placement for product launches on ${BRAND_NAME}.`,
      url: planUrl,
      price: (discountedCents / 100).toFixed(2),
      priceCurrency: "USD",
      availability:
        plan.price > 0 && !plan.externalId
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
      itemOffered: { "@id": `${pricingUrl}#service` },
      seller: { "@id": `${siteUrl}#organization` },
      ...(plan.type === "recurring_price" && plan.paymentFrequencyInterval
        ? {
            eligibleDuration: {
              "@type": "QuantitativeValue",
              value: plan.paymentFrequencyCount ?? 1,
              unitText: String(plan.paymentFrequencyInterval).toUpperCase(),
            },
          }
        : {}),
    }
  })

  const prices = offerNodes
    .map((offer) => Number(offer.price))
    .filter((price) => Number.isFinite(price))

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${pricingUrl}#product`,
        name: `${BRAND_NAME} launch placements`,
        description: `Product launch listings, promotion placements, and analytics for founders launching on ${BRAND_NAME}.`,
        brand: { "@id": `${siteUrl}#organization` },
        category: "Product launch directory",
        url: pricingUrl,
        offers: {
          "@type": "AggregateOffer",
          url: pricingUrl,
          priceCurrency: "USD",
          lowPrice: prices.length ? Math.min(...prices).toFixed(2) : "0.00",
          highPrice: prices.length ? Math.max(...prices).toFixed(2) : "0.00",
          offerCount: offerNodes.length,
        },
      },
      {
        "@type": "Service",
        "@id": `${pricingUrl}#service`,
        name: `${BRAND_NAME} product launch promotion`,
        description: `Launch, promote, and measure products with ${BRAND_NAME} directory placement, sponsored reach, and analytics.`,
        serviceType: "Product launch directory and promotion",
        provider: { "@id": `${siteUrl}#organization` },
        areaServed: "Worldwide",
        url: pricingUrl,
        hasOfferCatalog: { "@id": `${pricingUrl}#offer-catalog` },
      },
      {
        "@type": "OfferCatalog",
        "@id": `${pricingUrl}#offer-catalog`,
        name: `${BRAND_NAME} pricing plans`,
        url: pricingUrl,
        itemListElement: offerNodes,
      },
      {
        "@type": "WebPage",
        "@id": `${pricingUrl}#pricing-page`,
        url: pricingUrl,
        name: PAGE_TITLE,
        mainEntity: { "@id": `${pricingUrl}#offer-catalog` },
        potentialAction: {
          "@type": "RegisterAction",
          target: startUrl,
          name: `Start a ${BRAND_NAME} launch`,
        },
      },
    ],
  }
}

export default async function PricingPage() {
  const plans = await getPublicPlans()
  const {
    plan: weeklyPlan,
    price: weeklyPrice,
    includedInPro,
  } = getWeeklySponsorOffer(plans)
  const featuredPartner = getFeaturedPartnerOffers(plans)
  const directoryOffers = [
    {
      kind: "category",
      Icon: Layers,
      title: "Category sponsorship",
      slug: CATEGORY_SPONSOR_PLAN_SLUG,
      offer: getCategorySponsorOffer(plans),
    },
    {
      kind: "tag",
      Icon: Tags,
      title: "Tag sponsorship",
      slug: TAG_SPONSOR_PLAN_SLUG,
      offer: getTagSponsorOffer(plans),
    },
  ]
  const launchPlans = plans.filter(
    (plan) => !isStandalonePlacementPlan(plan.slug),
  )
  const catalog = new Set([
    ...selectPricingOfferPlans(launchPlans, "one_time_price"),
    ...selectPricingOfferPlans(launchPlans, "recurring_price"),
    ...plans.filter((plan) => isStandalonePlacementPlan(plan.slug)),
  ])
  const pricingStructuredData = buildPricingStructuredData([...catalog])
  const faqStructuredData = buildFaqStructuredData(
    PRICING_FAQS.map((faq) => ({ question: faq.question, answer: faq.answer })),
    { pageUrl: PRICING_PATH },
  )
  const hasFaqStructuredData = faqStructuredData.mainEntity.length > 0

  return (
    <>
      <CoreStructuredData
        scriptKeyPrefix="pricing"
        webPage={{ path: PRICING_PATH, name: PAGE_TITLE }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: PAGE_TITLE, path: PRICING_PATH },
          ],
        }}
      />
      <JsonLdScript
        data={pricingStructuredData}
        scriptKey="pricing-offers-jsonld"
      />
      {hasFaqStructuredData ? (
        <JsonLdScript data={faqStructuredData} scriptKey="pricing-faq-jsonld" />
      ) : null}

      <div className="pricing-sales">
        <header className="pricing-mast">
          <div className="pricing-width">
            <h1>Launch plans &amp; pricing</h1>
            <p>
              List your product for free. Add a launch boost or sponsor a spot
              where people discover their next tool.
            </p>
            <nav aria-label="Pricing sections">
              <a href="#plans">Launch plans</a>
              <a href="#sponsorships">Sponsorships</a>
              <a href="#faq">Billing questions</a>
            </nav>
          </div>
        </header>
        <div className="pricing-width">
          <section
            id="plans"
            aria-label="Launch plans"
            className="pricing-section"
          >
            {launchPlans.length ? (
              <PricingTable
                plans={launchPlans}
                disableSectionWrapper
                showTypeToggle
                cardVariant="placement"
              />
            ) : (
              <>
                <h2>Free listing</h2>
                <p className="my-3">Create a public page for your product.</p>
                <Button asChild>
                  <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                    Submit for free
                  </Link>
                </Button>
              </>
            )}
          </section>
          <section id="sponsorships" className="pricing-section">
            <header className="pricing-section-head">
              <div>
                <h2>Sponsorships</h2>
                <p>
                  Choose an exact spot. Products sponsoring the same spot take
                  turns hourly.
                </p>
              </div>
            </header>
            <div className="sponsor-options">
              <article
                id="weekly-sponsor"
                className="sponsor-option weekly-option"
              >
                <LayoutGrid aria-hidden className="sponsor-icon" />
                <h3>Weekly sponsor</h3>
                <p>
                  One of four sponsor cards on the homepage and in Guides. The
                  lead card also appears on Browse.
                </p>
                {weeklyPlan && (
                  <div className="sponsor-rate">
                    <strong>{weeklyPrice}</strong>{" "}
                    {weeklyPlan.priceSuffix ||
                      (weeklyPlan.type === "recurring_price"
                        ? "recurring"
                        : "one-time")}
                  </div>
                )}
                {weeklyPlan?.type === "recurring_price" && (
                  <p>Renews until canceled.</p>
                )}
                <div className="sponsor-footer">
                  <BookingLink plan={weeklyPlan} label="Book a weekly spot" />
                  {includedInPro && <span>Included with active Pro</span>}
                </div>
              </article>
              <article className="sponsor-option">
                <PanelsTopLeft aria-hidden className="sponsor-icon" />
                <h3>Featured partner</h3>
                <p>
                  Two partner cards share a row in the homepage launch grid.
                  Each row appears when the feed reaches that many products.
                </p>
                <ul className="partner-rates">
                  {featuredPartner.positions.map(
                    ({ after, slug, plan, price }) =>
                      plan && (
                        <li key={slug} id={slug}>
                          <span>After product {after}</span>
                          <strong>
                            {price} <small>/ {plan.boostForDays} days</small>
                          </strong>
                          {plan.externalId && (
                            <BookingLink
                              plan={plan}
                              label={`Book row after product ${after}`}
                            />
                          )}
                        </li>
                      ),
                  )}
                </ul>
                <div className="sponsor-footer">
                  {featuredPartner.pro?.externalId ? (
                    <BookingLink
                      plan={featuredPartner.pro}
                      label="Choose Pro for available rows"
                    />
                  ) : (
                    featuredPartner.pro && (
                      <span>
                        Active Pro placements qualify for available rows.
                      </span>
                    )
                  )}
                </div>
              </article>
              {directoryOffers.map(({ kind, title, slug, offer, Icon }) => (
                <article
                  key={slug}
                  id={slug}
                  className="sponsor-option directory-option"
                >
                  <Icon className="sponsor-icon" aria-hidden />
                  <h3>{title}</h3>
                  <p>
                    A single sponsored product in the sidebar of a matching{" "}
                    {kind} page.
                  </p>
                  {offer.standalone && (
                    <div className="sponsor-rate">
                      <strong>{offer.price}</strong>{" "}
                      {offer.standalone.priceSuffix ??
                        `for ${offer.standalone.boostForDays} days`}
                    </div>
                  )}
                  <div className="sponsor-footer">
                    <BookingLink
                      plan={offer.standalone}
                      label={`Book a ${kind} spot`}
                    />
                    {offer.includedPlans.length > 0 && (
                      <span>
                        Included with active{" "}
                        {Array.from(
                          new Set(offer.includedPlans.map((plan) => plan.name)),
                        ).join(" and ")}{" "}
                        placements
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
          <section id="faq" className="pricing-section pricing-faq">
            <h2>Billing &amp; placement questions</h2>
            <Accordion type="multiple">
              {PRICING_FAQS.map((faq, i) => (
                <AccordionItem key={faq.question} value={`faq-${i}`}>
                  <AccordionTrigger>{faq.question}</AccordionTrigger>
                  <AccordionContent>{faq.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>
      </div>
    </>
  )
}

function BookingLink({
  plan,
  label,
}: {
  plan?: PricingSchemaPlan
  label: string
}) {
  return plan?.externalId ? (
    <Link
      href={`${MEMBER_PRODUCTS_PATH}?planId=${encodeURIComponent(plan.id)}`}
      prefetch={false}
    >
      {label}
    </Link>
  ) : null
}
