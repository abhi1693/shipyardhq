import { SponsorShelfSkeleton } from "../homepage/SponsorShelfSkeleton"
import { Suspense } from "react"
import {
  WeeklySponsorShelf,
  WeeklySponsorOverflow,
} from "../homepage/WeeklySponsorShelf"
import { getPublicPlans } from "@/actions/public/plans/actions"
import { applyCache, DEFAULT_TTL, TAGS } from "@/lib/cache"
import { weekOf } from "@/lib/homepage/edition"
import { getWeeklySponsorOffer } from "@/lib/pricing/offer"
import { getWeeklySponsorCards } from "@/lib/server/homepage/weekly-sponsors"

async function getGuideSponsors() {
  "use cache"
  applyCache([TAGS.homepage, TAGS.products, TAGS.plans], DEFAULT_TTL.fast)
  const [sponsors, plans] = await Promise.all([
    getWeeklySponsorCards(weekOf(new Date())),
    getPublicPlans(),
  ])
  const { price, includedInPro } = getWeeklySponsorOffer(plans)
  return { sponsors, offer: { price, includedInPro } }
}

async function SponsorShelf() {
  const data = await getGuideSponsors().catch(() => null)
  if (!data) return null
  return (
    <div className="guide-sponsorships">
      <WeeklySponsorShelf sponsors={data.sponsors} offer={data.offer} />
      <WeeklySponsorOverflow sponsors={data.sponsors} />
    </div>
  )
}

export function GuideSponsorships() {
  return (
    <Suspense
      fallback={
        <div className="guide-sponsorships">
          <SponsorShelfSkeleton />
        </div>
      }
    >
      <SponsorShelf />
    </Suspense>
  )
}
