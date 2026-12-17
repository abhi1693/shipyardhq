import { Suspense } from "react"
import { campaignOptions } from "@/lib/submissions/campaigns"
import CampaignBuilder from "@/components/templates/member/submissions/CampaignBuilder"
import { readSubmissions, type ProductParams } from "../access"
import { saveCampaign } from "../actions"
import Loading from "../loading"

export const metadata = {
  title: "New submission campaign",
  robots: { index: false, follow: false },
}

export default function Page({ params }: ProductParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Builder params={params} />
    </Suspense>
  )
}

async function Builder({ params }: ProductParams) {
  const options = await readSubmissions(params, campaignOptions)
  return (
    <CampaignBuilder
      {...options}
      key={options.version}
      startAction={saveCampaign.bind(null, options.profile.slug)}
    />
  )
}
