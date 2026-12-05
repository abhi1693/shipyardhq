import { Globe2 } from "lucide-react"
import Link from "next/link"
import { ANALYTICS_PATH, MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { EditionLogo } from "./LaunchEdition"

type PreviewProduct = { name: string; logo?: string | null }

type SiteVisitDay = { date: Date; sessions: number }

const visitsFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
})
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

function VisitBars({ days }: { days: SiteVisitDay[] }) {
  if (days.length < 2) return null

  const daysPerBar = Math.ceil(days.length / 10)
  const averages: number[] = []
  for (let start = 0; start < days.length; start += daysPerBar) {
    const group = days.slice(start, start + daysPerBar)
    averages.push(
      group.reduce((sum, day) => sum + day.sessions, 0) / group.length,
    )
  }
  const peak = Math.max(...averages)
  if (peak === 0) return null

  return (
    <span aria-hidden="true" className="edition-visit-bars">
      {averages.map((average, index) => (
        <span
          key={days[index * daysPerBar].date.toISOString()}
          style={{
            height: `${(average / peak) * 100}%`,
            animationDelay: `${index * 90}ms`,
          }}
        />
      ))}
    </span>
  )
}

function SiteVisits({ days }: { days: SiteVisitDay[] }) {
  const windowDays = days.length
  const first = days[0]
  const last = days.at(-1)
  if (!first || !last) return null

  const visits = days.reduce((total, day) => total + day.sessions, 0)
  const range = dateFormatter.formatRange(first.date, last.date)
  const period = windowDays === 1 ? "1 day" : `${windowDays} days`

  return (
    <Link
      href={ANALYTICS_PATH}
      prefetch={false}
      className="edition-site-visits"
      title={`Shipyard traffic · ${range}`}
      aria-label={`View Shipyard analytics, ${visits.toLocaleString("en-US")} site visits over ${period}, ${range}`}
    >
      <VisitBars days={days} />
      <span>
        <strong>
          {visitsFormatter.format(visits)}{" "}
          {visits === 1 ? "site visit" : "site visits"}
        </strong>{" "}
        in {period}
      </span>
    </Link>
  )
}

export function LaunchHero({
  launchCount,
  current,
  products = [],
  traffic = [],
}: {
  launchCount?: number
  current?: boolean
  products?: PreviewProduct[]
  traffic?: SiteVisitDay[]
}) {
  const logos = [
    ...new Map(products.filter((p) => p.logo).map((p) => [p.logo, p])).values(),
  ].slice(0, 4)
  return (
    <header className="edition-intro">
      <SiteVisits days={traffic} />
      <h1>
        Discover new tools. <span>Launch your own.</span>
      </h1>
      <p>
        Shipyard is a launch directory for apps and tools from independent
        makers.
      </p>
      <form
        action={MEMBER_PRODUCTS_ADD_PATH}
        method="get"
        aria-label="Start a product listing"
        className="edition-listing-form"
      >
        <Globe2 size={18} aria-hidden />
        <input
          name="websiteUrl"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Your product website"
          placeholder="Your product URL"
          required
          maxLength={2048}
          pattern={String.raw`([Hh][Tt][Tt][Pp][Ss]?:\/\/)?[\p{L}\p{N}\-]+(\.[\p{L}\p{N}\-]+)+(:\d+)?([\/?#]\S*)?`}
          title="Enter a website such as example.com or https://example.com"
        />
        <button type="submit">List your product</button>
      </form>
      <a className="edition-launch-count" href="#launch-board">
        {!!logos.length && (
          <span className="edition-logo-stack" aria-hidden>
            {logos.map((p) => (
              <EditionLogo key={p.logo} product={p} size={25} />
            ))}
          </span>
        )}
        <span className="edition-browse-label">
          {current === false ? "Browse this edition" : "New on Shipyard"}
        </span>
        {launchCount !== undefined && launchCount > 0 && (
          <span className="edition-count-label">
            {launchCount.toLocaleString("en-US")}{" "}
            {launchCount === 1 ? "launch" : "launches"}
          </span>
        )}
      </a>
    </header>
  )
}
