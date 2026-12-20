import Link from "next/link"
import { Suspense } from "react"
import { connection } from "next/server"
import { z } from "zod"
import { Skeleton } from "@/components/atoms/skeleton"
import { Disclosure } from "@/components/atoms/disclosure"
import { ServiceArtwork } from "@/components/molecules/ServiceArtwork"
import { CampaignDecision } from "@/components/molecules/CampaignDecision"
import { creativeSchema } from "@/lib/commerce/creative"
import { titles, isSku, unitLabel, usd, skus } from "@/lib/commerce/catalog"
import { commerceMember } from "@/lib/server/commerce/access"
import { mode, paidUse } from "@/lib/server/commerce/ledger"
import { submissionQueue } from "@/lib/server/commerce/fulfillment"
import { formatLaunchDay } from "@/lib/products/launch"
import { directoryPath } from "@/lib/routes"
import prisma from "@/lib/prisma"
import { OfferSettings, DirectoryDecision } from "./controls"

export const metadata = {
  title: "Commerce admin",
  robots: { index: false, follow: false },
}

export default function CommerceAdmin() {
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <ReviewDesk />
    </Suspense>
  )
}

const submittedFields = z.object({
  name: z.string(),
  websiteUrl: z.string(),
  tagline: z.string(),
  description: z.string(),
})

async function ReviewDesk() {
  await connection()
  const member = await commerceMember(true)
  const providerMode = mode()
  const [offers, pending, tasks, held] = await Promise.all([
    prisma.commerceOffer.findMany(),
    prisma.adCampaign.findMany({
      where: { status: "pending", use: paidUse() },
      select: {
        id: true,
        sku: true,
        target: true,
        startsAt: true,
        endsAt: true,
        creative: true,
        use: {
          select: { line: { select: { order: { select: { userId: true } } } } },
        },
      },
      orderBy: { startsAt: "asc" },
      take: 100,
    }),
    submissionQueue(member.id),
    prisma.commerceOrder.findMany({
      where: { providerMode, state: "held" },
      select: { id: true, paymentId: true, totalCents: true, updatedAt: true },
      orderBy: { updatedAt: "asc" },
      take: 100,
    }),
  ])
  const now = new Date()
  return (
    <div className="space-y-6 wrap-anywhere">
      <header className="member-heading">
        <div>
          <h1>Commerce admin</h1>
          <p>
            Manage one-time offers and review paid work. Dodo environment ·{" "}
            {providerMode}
          </p>
        </div>
        <Link className="member-link" href="/member/admin/blog">
          Article reviews
        </Link>
      </header>
      {held.length > 0 && (
        <section className="member-panel">
          <div className="member-panel-heading">
            <h2>Orders on hold</h2>
          </div>
          <p className="px-5 pb-3 text-sm">
            Check these payments with Dodo before fulfilling any remaining work.
            A partial refund pauses the whole order.
          </p>
          {held.map((order) => (
            <p className="border-t p-5 text-sm" key={order.id}>
              {formatLaunchDay(order.updatedAt)} · {order.id} ·{" "}
              {order.paymentId} · {usd(order.totalCents)}
            </p>
          ))}
        </section>
      )}
      <section className="member-panel">
        <div className="member-panel-heading">
          <h2>Placement reviews</h2>
          <span>{pending.length}</span>
        </div>
        {!pending.length && (
          <p className="border-t p-5 text-sm">No ads waiting for review.</p>
        )}
        {pending.map((ad) => {
          const c = creativeSchema.safeParse(ad.creative).data
          const own = ad.use.line.order.userId === member.id
          return (
            <article
              key={ad.id}
              className="grid gap-5 border-t p-5 lg:grid-cols-2"
            >
              <div>
                {c && (
                  <ServiceArtwork ad={c} compact={ad.sku !== "billboard"} />
                )}
              </div>
              <div className="space-y-3 text-sm">
                <h3 className="font-semibold">
                  {isSku(ad.sku) ? titles[ad.sku] : ad.sku} {ad.target} ·{" "}
                  {formatLaunchDay(ad.startsAt)} to{" "}
                  {formatLaunchDay(new Date(ad.endsAt.getTime() - 1))} UTC
                </h3>
                {c ? (
                  <>
                    <p>{c.destination}</p>
                    {c.search && (
                      <p>
                        {c.search.tagline} · {c.search.keywords.join(", ")}
                      </p>
                    )}
                  </>
                ) : (
                  <p>Invalid creative. Return this placement for correction.</p>
                )}
                {own ? (
                  <p>Another admin needs to review your campaign.</p>
                ) : (
                  <CampaignDecision id={ad.id} review />
                )}
              </div>
            </article>
          )
        })}
      </section>
      <section className="member-panel">
        <div className="member-panel-heading">
          <h2>Directory submissions</h2>
          <span>{tasks.length}</span>
        </div>
        {!tasks.length ? (
          <p className="border-t p-5 text-sm">
            No submissions waiting for review.
          </p>
        ) : (
          <p className="px-5 pb-3 text-sm">
            Use only the approved product details and the directory’s free
            route. Check for prior submissions before acting. Return the credit
            if the requirements can’t be met.
          </p>
        )}
        {tasks.map((task) => {
          const profile = submittedFields.safeParse(task.campaign.snapshot).data
          const claim = task.attempts[0]
          const active = claim?.leaseUntil > now
          const owned = active && claim.workerId === member.id
          return (
            <article className="space-y-3 border-t p-5 text-sm" key={task.id}>
              <h3 className="font-semibold">
                {profile?.name} → {task.directory.name}
              </h3>
              {task.execution === "processing" && !active && (
                <p>
                  Previous claim expired. Check whether this submission was
                  already sent.
                </p>
              )}
              {owned && profile && (
                <>
                  <Link
                    className="member-link"
                    href={directoryPath(task.directory.slug)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open directory guide
                  </Link>
                  <p>{profile.websiteUrl}</p>
                  <p>{profile.tagline}</p>
                  <p className="whitespace-pre-wrap">{profile.description}</p>
                </>
              )}
              {active && !owned ? (
                <p>Claimed by another reviewer.</p>
              ) : (
                <DirectoryDecision
                  key={task.revision}
                  id={task.id}
                  revision={task.revision}
                  owned={owned}
                />
              )}
            </article>
          )
        })}
      </section>
      <section className="member-panel">
        <div className="member-panel-heading">
          <h2>Offers</h2>
          <Link href="/advertise" className="member-link">
            Preview landing page
          </Link>
        </div>
        <p className="px-5 pb-4 text-sm">
          Changes affect future purchases. Checkout requires a matching one-time
          USD price in Dodo. A disabled offer shows a preview price.
        </p>
        {skus.map((sku) => {
          const row = offers.find((o) => o.sku === sku)
          if (!row) return null
          const offer = { ...row, sku }
          return (
            <Disclosure
              key={sku}
              className="border-t px-5 py-4 text-sm"
              summary={
                <span className="flex flex-1 flex-wrap items-center justify-between gap-2">
                  <strong>{titles[sku]}</strong>
                  <span>
                    {usd(row.priceCents)} / {unitLabel(offer)} ·{" "}
                    {row.enabled ? "On sale" : "Preview"}
                  </span>
                </span>
              }
            >
              <OfferSettings key={row.version} offer={offer} />
            </Disclosure>
          )
        })}
      </section>
    </div>
  )
}
