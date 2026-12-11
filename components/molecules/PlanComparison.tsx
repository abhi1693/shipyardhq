import { Check, Minus } from "lucide-react"
import type { PricingOfferItem } from "@/lib/pricing/offer"

const featureNames: Record<string, string> = {
  "product-page": "Public product page",
  "website-link": "Website link with click tracking",
  "product.sitemap": "Product sitemap inclusion",
  "analytics.basic": "Views, visits, and traffic trends",
  sponsoredProducts: "Homepage launch feed",
  priorityPlacement: "Browse and directory results",
  "analytics.advanced": "Device, location, and AI crawler insights",
  "product.aiSearchReady": "AI-search badge and Markdown profile",
  homepageLaunch: "Launch of the Day eligibility",
  homepageFeaturedPartner: "Featured partner in the launch grid",
  partnerSpotlight: "Sitewide Partner Spotlight eligibility",
  heroWeeklySpot: "Weekly sponsorship on the homepage and Guides",
}

type ComparisonOffer = {
  plan: { id: string; name: string }
  benefits: PricingOfferItem[]
}

export function PlanComparison({ offers }: { offers: ComparisonOffer[] }) {
  const benefitMaps = offers.map(
    ({ benefits }) => new Map(benefits.map((item) => [item.id, item])),
  )
  const features = new Map(
    offers.flatMap(({ benefits }) =>
      benefits.map(
        (item) => [item.id, featureNames[item.id] ?? item.label] as const,
      ),
    ),
  )
  const shared: string[] = []
  const differences: {
    id: string
    name: string
    values: (string | undefined)[]
  }[] = []
  for (const [id, name] of features) {
    const values = benefitMaps.map((map) => {
      const benefit = map.get(id)
      return benefit && (benefit.placement ?? "Included")
    })
    if (values.every((value) => value === values[0])) {
      shared.push(values[0] === "Included" ? name : `${name} · ${values[0]}`)
    } else {
      differences.push({ id, name, values })
    }
  }

  const placementRows = differences.filter((row) =>
    row.values.some((value) => value && value !== "Included"),
  )
  const tierGroups = new Map<string, string[]>()
  for (const row of differences) {
    if (!row.values.includes("Included")) continue
    const names = offers
      .filter((_, i) => row.values[i] === "Included")
      .map(({ plan }) => plan.name)
    const label = names.length === 1 ? `${names[0]} only` : names.join(" and ")
    const group = tierGroups.get(label)
    if (group) group.push(row.name)
    else tierGroups.set(label, [row.name])
  }

  return (
    <section aria-labelledby="compare-features" className="plan-comparison">
      <h3 id="compare-features">Compare plan features</h3>
      <div className="comparison-layout">
        {differences.length > 0 && (
          <>
            <table
              className="comparison-table"
              aria-labelledby="compare-features"
            >
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  {offers.map(({ plan }) => (
                    <th key={plan.id} scope="col">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {differences.map(({ id, name, values }) => (
                  <tr key={id}>
                    <th scope="row">{name}</th>
                    {values.map((value, i) => (
                      <td key={offers[i].plan.id}>
                        {value === "Included" ? (
                          <>
                            <Check size={17} aria-hidden />
                            <span className="sr-only">Included</span>
                          </>
                        ) : (
                          (value ?? (
                            <>
                              <Minus size={13} aria-hidden />
                              <span className="sr-only">Not included</span>
                            </>
                          ))
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="comparison-mobile">
              <dl>
                {placementRows.map(({ id, name, values }) => (
                  <div key={id}>
                    <dt>{name}</dt>
                    {Array.from(new Set(values))
                      .filter((value) => value !== undefined)
                      .map((value) => (
                        <dd key={value}>
                          {value !== "Included" && <span>{value} · </span>}
                          {offers
                            .filter((_, i) => values[i] === value)
                            .map(({ plan }) => plan.name)
                            .join(" and ")}
                        </dd>
                      ))}
                  </div>
                ))}
              </dl>
              {Array.from(tierGroups, ([label, names]) => (
                <div className="comparison-tier" key={label}>
                  <h4>{label}</h4>
                  <ul>
                    {names.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
        {shared.length > 0 && (
          <div className="comparison-shared">
            <h4>
              {offers.length === 1
                ? `Included with ${offers[0].plan.name}`
                : "Included with every plan"}
            </h4>
            <ul>
              {shared.map((name) => (
                <li key={name}>
                  <Check size={15} aria-hidden />
                  {name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
