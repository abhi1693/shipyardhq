import { Suspense } from "react"
import Link from "next/link"
import { JsonLdScript } from "next-seo"
import { BarChart3, Megaphone, Pin } from "lucide-react"

import {
  PRICING_FAQS,
  PricingPlansList,
  PricingPlansSkeleton,
} from "@/components/templates/public/pricing/page-content"
import { getPublicPlans } from "@/actions/public/plans/actions"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/atoms/accordion"
import { Image } from "@/components/atoms/image"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import {
  PricingFinalCta,
  PricingMobileStickyCta,
} from "@/components/organisms/PricingConversionJourney"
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
} from "@/lib/pricing/offer"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { BRAND_NAME } from "@/lib/brand"

const PAGE_TITLE = "Pricing"
const PRICING_DASHBOARD_IMAGE_URL =
  "https://media.shipyardhq.dev/global/pricing/dashboard-preview.webp"
const PRICING_DASHBOARD_IMAGE_SIZES =
  "(min-width: 1024px) 560px, calc(100vw - 32px)"
export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: `Transparent pricing to list, launch, promote, and measure your product on ${BRAND_NAME}.`,
  canonical: PRICING_PATH,
})

const PLACEMENT_POINTS = [
  {
    icon: Megaphone,
    title: "Partner Spotlights",
    body: "Spotlight placements keep your product visible while builders browse active categories.",
  },
  {
    icon: Pin,
    title: "Priority Placements",
    body: "Stay near the top of launch feeds during the window that matters most.",
  },
  {
    icon: BarChart3,
    title: "AI traffic intelligence",
    body: "See AI crawler attention alongside device, browser, operating-system, and location insights.",
  },
] as const

type PricingSchemaPlan = Awaited<ReturnType<typeof getPublicPlans>>[number]

function buildPricingStructuredData(plans: PricingSchemaPlan[]) {
  const siteUrl = resolveSiteUrl()
  const pricingUrl = `${siteUrl}${PRICING_PATH}`
  const startUrl = `${siteUrl}${MEMBER_PRODUCTS_ADD_PATH}`
  const normalizedPlans = plans.length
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
    const discount =
      typeof plan.discount === "number" && plan.discount > 0
        ? Math.min(plan.discount, 100)
        : 0
    const discountedCents = Math.max(
      0,
      Math.round((plan.price ?? 0) * (1 - discount / 100)),
    )
    const planUrl = plan.slug
      ? `${pricingUrl}#${plan.slug}`
      : `${pricingUrl}#plans`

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
        isStandalonePlacementPlan(plan.slug) && !plan.externalId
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
      title: "Category sponsorship",
      slug: CATEGORY_SPONSOR_PLAN_SLUG,
      offer: getCategorySponsorOffer(plans),
    },
    {
      kind: "tag",
      title: "Tag sponsorship",
      slug: TAG_SPONSOR_PLAN_SLUG,
      offer: getTagSponsorOffer(plans),
    },
  ]
  const pricingStructuredData = buildPricingStructuredData(plans)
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

      <main className="bg-[#f6f8fa] text-[#162e3b]">
        <section
          id="plans"
          className="mx-auto max-w-[1200px] scroll-mt-16 px-4 py-10 sm:px-6"
        >
          <div>
            <header className="mx-auto mb-6 max-w-2xl text-center">
              <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Promote your launch.
              </h1>
              <p className="mt-3 text-base text-[#506673]">
                Compare where your product appears with a Featured or Pro launch
                placement.
              </p>
            </header>
            <Suspense
              fallback={<PricingPlansSkeleton withSectionWrapper={false} />}
            >
              <PricingPlansList
                disableSectionWrapper
                showTypeToggle
                cardVariant="placement"
              />
            </Suspense>
          </div>
        </section>

        <section
          id="weekly-sponsor"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-6"
        >
          <div className="rounded-xl border border-[#cbded0] bg-[#edf4ed] p-6 text-[#294a35]">
            <h2 className="text-xl font-bold tracking-tight">
              Weekly sponsorships
            </h2>
            <p className="mt-1 max-w-2xl text-sm">
              Showcase your product with a visual card in the sponsor section at
              the top of the homepage. Four cards are visible before the launch
              grid.
              {includedInPro &&
                " Included throughout your active Pro placement."}
            </p>
            {weeklyPlan && (
              <div className="mt-4">
                <p>
                  <strong>
                    {weeklyPrice} {weeklyPlan.priceSuffix}
                  </strong>{" "}
                  standalone. Renews weekly until canceled.
                </p>
                {weeklyPlan.externalId ? (
                  <Link
                    href={`${MEMBER_PRODUCTS_PATH}?planId=${encodeURIComponent(weeklyPlan.id)}`}
                    className="mt-3 inline-block rounded-lg bg-[#294a35] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Choose a product
                  </Link>
                ) : (
                  <p className="mt-2 text-sm">
                    Standalone checkout coming soon.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto mt-5 max-w-6xl scroll-mt-20 px-4 sm:px-6">
          <div className="rounded-xl border border-[#e4d5e7] bg-[#f9f2fa] p-6 text-[#49314d]">
            <h2 className="text-xl font-bold tracking-tight">
              Featured partner
            </h2>
            <p className="mt-1 text-sm">
              Each row features two partner cards. Choose how early yours
              appears in the weekly launch grid. A row appears once the list
              reaches its product count.
            </p>
            <ul className="mt-4 divide-y divide-[#e4d5e7]">
              {featuredPartner.positions.map(
                ({ after, slug, plan, price }) =>
                  plan && (
                    <li
                      key={slug}
                      id={slug}
                      className="flex scroll-mt-20 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm"
                    >
                      <span>After product {after}</span>
                      <span>
                        <strong>{price}</strong> for {plan.boostForDays} days
                      </span>
                      {plan.externalId && (
                        <Link
                          className="font-semibold underline underline-offset-2"
                          href={`${MEMBER_PRODUCTS_PATH}?planId=${encodeURIComponent(plan.id)}`}
                        >
                          Choose a product
                        </Link>
                      )}
                    </li>
                  ),
              )}
            </ul>
            {featuredPartner.positions.some(
              ({ plan }) => plan && !plan.externalId,
            ) && <p className="mt-2 text-sm">Standalone booking opens soon.</p>}
            {featuredPartner.pro && (
              <p className="mt-4 text-sm">
                Active Pro placements can appear in available positions.
                {featuredPartner.pro.externalId && (
                  <>
                    {" "}
                    <Link
                      className="font-semibold underline underline-offset-2"
                      href={`${MEMBER_PRODUCTS_PATH}?planId=${encodeURIComponent(featuredPartner.pro.id)}`}
                    >
                      Choose a product for Pro
                    </Link>
                  </>
                )}
              </p>
            )}
          </div>
        </section>

        {directoryOffers.map(({ kind, title, slug, offer }) => (
          <section
            key={slug}
            id={slug}
            className="mx-auto mt-5 max-w-6xl scroll-mt-20 px-4 sm:px-6"
          >
            <div className="rounded-xl border border-[#e4d5e7] bg-[#f9f2fa] p-6 text-[#49314d]">
              <h2 className="text-xl font-bold tracking-tight">{title}</h2>
              <p className="mt-1 text-sm">
                One sponsored product appears in the sidebar of each matching
                {kind} page.
              </p>
              {!offer.standalone && (
                <p className="mt-2 text-sm">Standalone booking opens soon.</p>
              )}
              {offer.standalone && (
                <>
                  <p className="mt-3 text-sm">
                    <strong>{offer.price}</strong>{" "}
                    {offer.standalone.priceSuffix ??
                      `for ${offer.standalone.boostForDays} days`}
                  </p>
                  {offer.standalone.externalId ? (
                    <Link
                      className="mt-2 inline-block text-sm font-semibold underline underline-offset-2"
                      href={`${MEMBER_PRODUCTS_PATH}?planId=${encodeURIComponent(offer.standalone.id)}`}
                    >
                      Choose a product
                    </Link>
                  ) : (
                    <p className="mt-2 text-sm">
                      Standalone booking opens soon.
                    </p>
                  )}
                </>
              )}
              {offer.includedPlans.length > 0 && (
                <p className="mt-3 text-sm">
                  Included with active{" "}
                  {Array.from(
                    new Set(offer.includedPlans.map((plan) => plan.name)),
                  ).join(" and ")}{" "}
                  placements.
                </p>
              )}
            </div>
          </section>
        ))}

        <section className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 md:py-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold leading-10 text-black">
                What your placement includes
              </h2>
              <p className="mt-4 max-w-xl text-base leading-6 text-[#43474c]">
                Compare placement windows and use your product analytics to see
                which visits turn into website clicks.
              </p>

              <div className="mt-10 space-y-8">
                {PLACEMENT_POINTS.map((point) => {
                  const Icon = point.icon

                  return (
                    <div key={point.title} className="flex gap-4">
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[#dce9ff] text-black">
                        <Icon className="size-5" aria-hidden />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold leading-5 text-black">
                          {point.title}
                        </h3>
                        <p className="mt-1 text-[11px] font-medium leading-[16px] text-[#43474c]">
                          {point.body}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
              <Image
                src={PRICING_DASHBOARD_IMAGE_URL}
                alt="Product analytics dashboard preview with line charts and launch growth metrics."
                width={900}
                height={650}
                sizes={PRICING_DASHBOARD_IMAGE_SIZES}
                className="h-full min-h-[320px] w-full object-cover"
              />
            </div>
          </div>
        </section>

        <section className="bg-[#edf2f4] px-4 py-20 sm:px-6 md:py-24">
          <div className="mx-auto max-w-2xl">
            <div className="mb-12 text-center md:mb-16">
              <h2 className="text-3xl font-bold leading-10 text-black">FAQ</h2>
              <p className="mt-2 text-sm leading-5 text-[#43474c]">
                Quick answers about plans, upgrades, and credits.
              </p>
            </div>

            <Accordion type="multiple" className="space-y-4" id="faq">
              {PRICING_FAQS.map((faq, index) => (
                <AccordionItem
                  key={faq.question}
                  value={`pricing-faq-${index}`}
                  className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white px-6"
                >
                  <AccordionTrigger className="text-left text-sm font-bold text-black hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-6 text-[#43474c]">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        <PricingFinalCta />
        <PricingMobileStickyCta />
      </main>
    </>
  )
}
