import Link from "next/link"
import type { ReactNode } from "react"
import {
  BrowserIcon,
  FlagIcon,
  OsIcon,
  deviceIcon,
} from "@/components/molecules/AnalyticsShared"
import {
  BadgeCheck,
  Bot,
  ChartNoAxesColumn,
  CircleHelp,
  Clock3,
  Globe2,
  Layers,
  MonitorSmartphone,
} from "lucide-react"
import {
  TrafficTrend,
  HourlyActivity,
  type HourlyPoint,
} from "@/components/molecules/AnalyticsTrafficCharts"

import {
  formatPublicCount,
  formatTrafficShare,
  roundPublicCount,
} from "@/lib/analytics/publicDisplay"
export type PublicAnalyticsRankedItem = {
  key: string
  label: string
  share: number | null
  code?: string | null
  href?: string
}

type Props = {
  crawlerShare: number | null
  crawlerResponses: PublicAnalyticsRankedItem[]
  rangeLabel: string
  leadingPagesShare: number | null
  visits: number
  points: { label: string; visits: number | null }[]
  hourlyActivity: HourlyPoint[]
  products: PublicAnalyticsRankedItem[]
  countries: PublicAnalyticsRankedItem[]
  browsers: PublicAnalyticsRankedItem[]
  operatingSystems: PublicAnalyticsRankedItem[]
  devices: PublicAnalyticsRankedItem[]
  trafficComposition: {
    browser: number | null
    verified: number | null
    unclassifiedOnly: boolean
    other: number | null
    verifiedCategories: PublicAnalyticsRankedItem[]
  }
}

function RankedList({
  items,
  icon,
}: {
  items: PublicAnalyticsRankedItem[]
  icon?: (entry: PublicAnalyticsRankedItem) => ReactNode
}) {
  if (!items.length)
    return (
      <p className="traffic-empty">No breakdown available for this period.</p>
    )
  return (
    <ol className="traffic-list">
      {items.map((item) => (
        <li key={item.key}>
          <span className="traffic-item-label">
            {icon && <span aria-hidden>{icon(item)}</span>}
            {item.href ? (
              <Link href={item.href}>{item.label}</Link>
            ) : (
              item.label
            )}
          </span>
          <span className="traffic-track" aria-hidden>
            <i style={{ width: (item.share?.toFixed(1) ?? "0") + "%" }} />
          </span>
          <div className="traffic-row-number">
            <strong>{formatTrafficShare(item.share)}</strong>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function AnalyticsPublicDashboard({
  crawlerShare,
  crawlerResponses,
  rangeLabel,
  leadingPagesShare,
  visits,
  points,
  hourlyActivity,
  products,
  countries,
  browsers,
  operatingSystems,
  devices,
  trafficComposition,
}: Props) {
  const observed = points.filter(
    (point): point is { label: string; visits: number } =>
      point.visits !== null,
  )
  if (!observed.length)
    return (
      <p className="traffic-empty traffic-panel">
        Traffic data is unavailable for {rangeLabel}.
      </p>
    )
  const peak = observed.reduce((highest, point) =>
    point.visits > highest.visits ? point : highest,
  )
  const typical = [...observed].sort((a, b) => a.visits - b.visits)
  const median =
    (typical[Math.floor((typical.length - 1) / 2)].visits +
      typical[Math.floor(typical.length / 2)].visits) /
    2
  const segments = [
    {
      key: "browser",
      label: "Browser traffic",
      Icon: MonitorSmartphone,
      value: trafficComposition.browser,
    },
    {
      key: "verified",
      label: "Verified bots and crawlers",
      Icon: BadgeCheck,
      value: trafficComposition.verified,
    },
    {
      key: "other",
      label: "Other or unclassified",
      Icon: CircleHelp,
      value: trafficComposition.other,
    },
  ]
  return (
    <>
      <div className="traffic-overview">
        <section className="traffic-summary" aria-labelledby="site-visits">
          <p className="traffic-period">{rangeLabel}</p>
          <h2 id="site-visits">Sitewide visits</h2>
          <strong className="traffic-total">{formatPublicCount(visits)}</strong>
          {products.length > 0 && leadingPagesShare != null && (
            <p className="traffic-featured-share">
              The{" "}
              {products.length === 1
                ? "leading product page"
                : "top " + products.length + " product pages"}{" "}
              accounted for{" "}
              <strong>{formatTrafficShare(leadingPagesShare)}</strong> of all
              site requests.
            </p>
          )}
        </section>
        <TrafficTrend
          points={points.map((point) => ({
            label: point.label,
            visits:
              point.visits == null ? null : roundPublicCount(point.visits),
          }))}
        />
      </div>
      <section className="traffic-highlights" aria-label="Visit patterns">
        <div>
          <h2>Typical day</h2>
          <p>
            <strong>{formatPublicCount(median)}</strong> median daily visits
          </p>
        </div>
        {peak.visits > 0 && (
          <div>
            <h2>Peak day</h2>
            <p>
              <strong>{formatPublicCount(peak.visits)}</strong> visits on{" "}
              {peak.label}
            </p>
          </div>
        )}
      </section>
      <div className="traffic-pair">
        <section className="traffic-panel">
          <header>
            <h2>
              <Layers aria-hidden />
              Leading product pages
            </h2>
            <small>Share of requests to these pages</small>
          </header>
          <RankedList items={products} />
        </section>
        <section className="traffic-panel">
          <header>
            <h2>
              <Globe2 aria-hidden />
              Traffic by country
            </h2>
            <small>Share of requests from these countries</small>
          </header>
          <RankedList
            items={countries}
            icon={(item) => (
              <FlagIcon code={item.code} name={item.label} variant="image" />
            )}
          />
        </section>
        <section className="traffic-panel traffic-mix">
          <header>
            <h2>
              <ChartNoAxesColumn aria-hidden />
              Traffic composition
            </h2>
          </header>
          {trafficComposition.browser != null ? (
            <>
              <div className="traffic-stack" aria-hidden>
                {segments.map((segment) => (
                  <span
                    key={segment.key}
                    data-segment={segment.key}
                    style={{ width: segment.value?.toFixed(1) + "%" }}
                  />
                ))}
              </div>
              <dl>
                {segments.map(({ key, Icon, label, value }) => (
                  <div key={key}>
                    <dt>
                      <Icon size={16} aria-hidden />
                      {label}
                    </dt>
                    <dd>{formatTrafficShare(value)}</dd>
                  </div>
                ))}
              </dl>
              {trafficComposition.unclassifiedOnly && (
                <p className="traffic-note">
                  Traffic type was unclassified for this period. Browser names
                  are reported separately.
                </p>
              )}
            </>
          ) : (
            <p className="traffic-empty">
              No traffic classification is available for this period.
            </p>
          )}
        </section>
      </div>
      <section className="traffic-details">
        <h2>Browsers, devices and operating systems</h2>
        <p className="traffic-caption">
          Each percentage is a share of requests among the entries shown in that
          panel.
        </p>
        <div className="traffic-systems">
          {[
            {
              title: "Browsers",
              items: browsers,
              icon: (item: PublicAnalyticsRankedItem) => (
                <BrowserIcon name={item.label} />
              ),
            },
            {
              title: "Devices",
              items: devices,
              icon: (item: PublicAnalyticsRankedItem) => deviceIcon(item.label),
            },
            {
              title: "Operating systems",
              items: operatingSystems,
              icon: (item: PublicAnalyticsRankedItem) => (
                <OsIcon name={item.label} />
              ),
            },
          ].map((group) => (
            <section className="traffic-panel" key={group.title}>
              <header>
                <h3>{group.title}</h3>
              </header>
              <RankedList items={group.items} icon={group.icon} />
            </section>
          ))}
        </div>
      </section>
      <section className="traffic-panel traffic-lower">
        <header>
          <h2>
            <Clock3 aria-hidden />
            Hourly visits
          </h2>
        </header>
        <HourlyActivity
          points={hourlyActivity.map((point) => ({
            ...point,
            visits: roundPublicCount(point.visits),
          }))}
        />
      </section>
      <section className="traffic-panel traffic-lower">
        <header>
          <h2>
            <Bot aria-hidden />
            Crawler activity
          </h2>
        </header>
        {crawlerShare != null && crawlerShare > 0 ? (
          <p className="traffic-note">
            Verified AI crawlers generated{" "}
            <strong>{formatTrafficShare(crawlerShare)}</strong> of all site
            requests.
          </p>
        ) : (
          <p className="traffic-note">
            No verified AI crawler traffic was identified for this period.
          </p>
        )}
        <div className="traffic-crawler-breakdowns">
          {trafficComposition.verifiedCategories.length > 0 && (
            <div>
              <h3>Share of verified crawler traffic</h3>
              <RankedList items={trafficComposition.verifiedCategories} />
            </div>
          )}
          {crawlerResponses.length > 0 && (
            <div>
              <h3>Share of recorded AI crawler responses</h3>
              <RankedList items={crawlerResponses} />
            </div>
          )}
        </div>
      </section>
    </>
  )
}
