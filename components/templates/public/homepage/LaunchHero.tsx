import { SkeletonLine } from "@/components/atoms/skeleton"
import { ListingForm } from "./ListingForm"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import Link from "next/link"
import { ANALYTICS_PATH } from "@/lib/routes"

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

export function SiteVisits({ days }: { days: SiteVisitDay[] }) {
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
      aria-description={`${visits.toLocaleString("en-US")} site visits, ${range}. View Shipyard analytics.`}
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

export function EditionBrowseLink({
  launchCount,
  current,
}: {
  launchCount?: number
  current?: boolean
}) {
  if (launchCount === 0) return null
  return (
    <a className="edition-launch-count" href="#launch-board">
      <span className="edition-browse-label">
        {current === false ? "Browse this edition" : "New on Shipyard"}
      </span>
      {launchCount === undefined ? (
        <span className="edition-count-label" aria-hidden="true">
          <SkeletonLine className="w-[4.25rem]" />
        </span>
      ) : (
        <span className="edition-count-label">
          {launchCount.toLocaleString("en-US")}{" "}
          {launchCount === 1 ? "launch" : "launches"}
        </span>
      )}
    </a>
  )
}

export function LaunchHero({
  count,
  current = true,
  hasRecent = false,
}: {
  count: number
  hasRecent?: boolean
  current?: boolean
}) {
  const quietWeek = current && count === 0 && hasRecent
  const discovery = count > 0 || quietWeek
  return (
    <header className="edition-intro">
      {discovery ? (
        <>
          <h1>
            Find tools built by <span>independent makers.</span>
          </h1>
          <p>
            Shipyard HQ brings new apps and tools together each week so you can
            find the right one for your next project.
          </p>
          <div className="edition-actions">
            {quietWeek ? (
              <a className="edition-launch-count" href="#launch-board">
                Browse recent launches
              </a>
            ) : (
              <EditionBrowseLink launchCount={count} current={current} />
            )}
            <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
              List your product
            </Link>
          </div>
        </>
      ) : (
        <>
          <h1>
            Give your product <span>a place to be found.</span>
          </h1>
          <p>
            Shipyard HQ is a weekly launch directory for independent makers. Get
            a public page for your product so people can find it by category.
          </p>
          <ListingForm />
          <small>You’ll need an account to finish your listing.</small>
        </>
      )}
    </header>
  )
}
