import { Suspense } from "react"
import { connection } from "next/server"
import { randomUUID } from "node:crypto"
import Link from "next/link"
import { Button } from "@/components/atoms/button"
import { Skeleton } from "@/components/atoms/skeleton"
import { ServiceArtwork, sampleAd } from "@/components/molecules/ServiceArtwork"
import { commerceMember } from "@/lib/server/commerce/access"
import {
  campaignHistory,
  ownedProducts,
  reservations,
} from "@/lib/server/commerce/scheduling"
import { catalog, inventory } from "@/lib/server/commerce/ledger"
import { campaignState, isAd, titles, DAY } from "@/lib/commerce/catalog"
import { bookingDates } from "@/lib/commerce/creative"
import { formatLaunchDay, launchDay } from "@/lib/products/launch"
import { CampaignBuilder } from "./builder"
import { CampaignDecision } from "@/components/molecules/CampaignDecision"

export const metadata = {
  title: "My campaigns",
  robots: { index: false, follow: false },
}
type Props = { searchParams: Promise<{ product?: string; service?: string }> }
export default function Campaigns(props: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-72" />}>
      <Workspace {...props} />
    </Suspense>
  )
}
async function Workspace({ searchParams }: Props) {
  await connection()
  const user = await commerceMember()
  const now = new Date()
  const [history, offers, { available, nextDays }, products, query] =
    await Promise.all([
      campaignHistory(user.id),
      catalog(),
      inventory(user.id),
      ownedProducts(user.id),
      searchParams,
    ])
  const options = offers.flatMap((o) =>
    isAd(o.sku) && available[o.sku]
      ? [{ ...o, sku: o.sku, days: nextDays[o.sku]!, count: available[o.sku]! }]
      : [],
  )
  const targets = [
    "",
    ...products.flatMap((p) =>
      [...p.categories, ...p.keywords].map((t) => t.slug),
    ),
  ]
  const taken = options.length
    ? await reservations(
        { sku: { in: options.map((o) => o.sku) }, target: { in: targets } },
        now,
      )
    : []
  return (
    <>
      <header className="member-heading">
        <div>
          <h1>My campaigns</h1>
          <p>
            Schedule purchased placements and track how your promotions perform.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link className="member-link" href="/member/purchases">
            My purchases
          </Link>
          <Button asChild className="member-primary">
            <Link href="/advertise">Buy a placement</Link>
          </Button>
        </div>
      </header>
      {options.length && products.length ? (
        <CampaignBuilder
          key={history.map((a) => a.id + a.status).join()}
          requestId={randomUUID()}
          products={products}
          offers={options}
          taken={taken}
          dates={bookingDates(now)}
          today={launchDay(now)}
          product={query.product}
          service={query.service}
        />
      ) : (
        <section className="member-panel mb-6 grid items-center gap-6 p-5 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-xl font-semibold">
              {!products.length
                ? "Publish your product first"
                : !history.length
                  ? "Start your first campaign"
                  : "Ready for another campaign?"}
            </h2>
            <p className="max-w-md text-sm leading-6 text-[#526964]">
              {!products.length
                ? "Once your listing is public, you can assign a placement and choose an available start date."
                : "Buy a placement, choose a product and submit your campaign for review. We’ll hold the dates while we review it."}
            </p>
            <Button asChild variant="outline">
              <Link
                href={!products.length ? "/member/products/add" : "/advertise"}
              >
                {!products.length ? "Launch free" : "See placements and prices"}
              </Link>
            </Button>
          </div>
          <div>
            <ServiceArtwork sample ad={sampleAd} />
            <p className="mt-2 text-xs text-[#526964]">Example billboard</p>
          </div>
        </section>
      )}
      {!!history.length && (
        <section className="member-panel mt-6">
          <header className="member-panel-heading">
            <h2>Campaign history</h2>
            <span className="text-xs text-[#526964]">Dates in UTC</span>
          </header>
          {history.map((c) => {
            const state =
              c.use.line.order.state === "held"
                ? "On hold"
                : campaignState(c, now)
            return (
              <article
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 border-t p-5 text-sm"
              >
                <div className="min-w-0 space-y-1">
                  <h3 className="font-semibold wrap-anywhere">
                    {c.creative.name} · {isAd(c.sku) ? titles[c.sku] : c.sku}
                    {c.target && " · " + c.target}
                  </h3>
                  <p className="text-[#526964]">
                    {formatLaunchDay(c.startsAt)} –{" "}
                    {formatLaunchDay(new Date(c.endsAt.getTime() - DAY))}
                  </p>
                  <p className="font-semibold text-teal-800">{state}</p>
                  {c.feedback && (
                    <p className="wrap-anywhere text-[#526964]">{c.feedback}</p>
                  )}
                </div>
                <div className="flex gap-6">
                  {[
                    ["Views", c.views],
                    ["Clicks", c.clicks],
                    [
                      "CTR",
                      c.views
                        ? ((c.clicks / c.views) * 100).toFixed(1) + "%"
                        : "—",
                    ],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <span className="text-xs text-[#526964]">{k}</span>
                      <p className="font-semibold tabular-nums">{v}</p>
                    </div>
                  ))}
                </div>
                {["Scheduled", "In review", "Review overdue"].includes(
                  state,
                ) && <CampaignDecision id={c.id} />}
              </article>
            )
          })}
        </section>
      )}
    </>
  )
}
