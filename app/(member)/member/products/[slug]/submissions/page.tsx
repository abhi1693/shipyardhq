import { Suspense } from "react"
import { dashboard } from "@/lib/submissions/campaigns"
import SubmissionDashboard from "@/components/templates/member/submissions/SubmissionDashboard"
import { readSubmissions, type ProductParams } from "./access"
import { cancelCampaign, updateInbox, approveAssistance } from "./actions"
import Loading from "./loading"

export const metadata = {
  title: "Directory submissions",
  robots: { index: false, follow: false },
}
type Props = ProductParams & { searchParams: Promise<{ campaign?: string }> }

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Workspace {...props} />
    </Suspense>
  )
}

async function Workspace({ params, searchParams }: Props) {
  const { campaign } = await searchParams
  const data = await readSubmissions(params, (db, owner) =>
    dashboard(db, owner, typeof campaign === "string" ? campaign : undefined),
  )
  return (
    <SubmissionDashboard
      {...data}
      key={data.campaign?.id ?? data.product.slug}
      approvalAction={approveAssistance.bind(null, data.product.slug)}
      campaignAction={cancelCampaign.bind(null, data.product.slug)}
      inboxAction={updateInbox.bind(null, data.product.slug)}
    />
  )
}
