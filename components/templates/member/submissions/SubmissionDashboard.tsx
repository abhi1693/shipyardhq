"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ListChecks, Plus } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { Disclosure } from "@/components/atoms/disclosure"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/atoms/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/atoms/table"
import {
  memberProductSubmissionsPath,
  DIRECTORIES_PATH,
  directoryPath,
} from "@/lib/routes"
import { methodLabels } from "@/lib/directories/catalog"
import type { Campaign, Dashboard } from "@/lib/submissions/campaigns"
import {
  assistedConsent,
  type QueueInput,
  type CampaignInput,
  type ChangeInboxInput,
} from "@/lib/submissions/input"
import { SavedInbox } from "./CampaignInbox"
import {
  Choice,
  Check,
  dateLabel,
  Identity,
  muted,
  SubmissionHeader,
  type Result,
} from "./Parts"

type Props = Dashboard & {
  approvalAction: (input: QueueInput) => Promise<Result>
  campaignAction: (input: CampaignInput) => Promise<Result>
  inboxAction: (input: ChangeInboxInput) => Promise<Result>
}

function RequestAssistance({
  campaign,
  available,
  approvalAction,
}: {
  campaign: Campaign
  available: number
  approvalAction: Props["approvalAction"]
}) {
  const [pending, run] = useTransition()
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  const count = campaign.targets.length
  const units = count === 1 ? "1 submission" : count + " submissions"
  function approve() {
    if (!confirmed || available < count || pending) return
    run(async () => {
      try {
        const result = await approvalAction({
          campaignId: campaign.id,
          version: campaign.updatedAt.toISOString(),
          consent: assistedConsent,
          targetIds: campaign.targets.map((t) => t.id),
        })
        if (result.error) setError(result.error)
        else router.refresh()
      } catch {
        setError(
          "We couldn’t queue the campaign. Refresh and check its status.",
        )
      }
    })
  }
  return (
    <section className="member-panel space-y-3 p-5">
      <h2 className="font-semibold">Submit with Shipyard</h2>
      <p className={muted}>
        Your saved list is free to use on your own. Our team can submit the
        saved details to these directories for one credit each. We return
        credits for submissions we can’t make. Each directory decides whether to
        publish.
      </p>
      <p className="text-sm font-medium">
        {units} needed · {available} credits available
      </p>
      {available < count ? (
        <Button variant="outline" asChild>
          <Link href="/advertise#directories">Get directory submissions</Link>
        </Button>
      ) : (
        <>
          <Check
            id="approve-submissions"
            checked={confirmed}
            onChange={setConfirmed}
          >
            I authorize Shipyard to send the saved product details to the listed
            directories using their free submission routes.
          </Check>
          <Button
            className="member-primary"
            disabled={!confirmed || pending}
            pending={pending}
            onClick={approve}
          >
            Approve {units}
          </Button>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </section>
  )
}

function CancelCampaign({
  campaign,
  campaignAction,
}: {
  campaign: Campaign
  campaignAction: Props["campaignAction"]
}) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const [pending, run] = useTransition()
  function cancel() {
    run(async () => {
      setError("")
      try {
        const result = await campaignAction({
          campaignId: campaign.id,
          version: campaign.updatedAt.toISOString(),
        })
        if (result.error) return setError(result.error)
        setOpen(false)
      } catch {
        setError("Connection interrupted. Refresh before trying again.")
      }
    })
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Cancel campaign
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel this campaign?</DialogTitle>
          <DialogDescription>
            You’ll keep the saved details and can select these directories again
            in another campaign.
            {campaign.inbox && " The saved inbox login will be erased."}
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p className="text-sm text-red-800" role="alert">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Keep campaign</Button>
          </DialogClose>
          <Button variant="destructive" pending={pending} onClick={cancel}>
            Confirm cancellation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const labels = {
  pending: "Pending",
  cancelled: "Cancelled",
  completed: "Completed",
  running: "Running",
  paused: "Paused",
}

export default function SubmissionDashboard({
  product,
  campaigns,
  campaign,
  campaignAction,
  canStoreInbox,
  available,
  approvalAction,
  inboxAction,
}: Props) {
  const router = useRouter()
  const base = memberProductSubmissionsPath(product.slug)
  const create = (
    <Button className="member-primary" asChild>
      <Link href={base + "/new"}>
        <Plus aria-hidden />
        New campaign
      </Link>
    </Button>
  )
  const heading = (
    <SubmissionHeader product={product} title="Directory submissions">
      {campaign && create}
    </SubmissionHeader>
  )
  if (!campaign)
    return (
      <>
        {heading}
        <section className="member-panel flex flex-wrap items-center gap-5 p-5 sm:p-6">
          <div className="grid size-12 place-items-center rounded-lg bg-[#edf5f0] text-primary">
            <ListChecks aria-hidden />
          </div>
          <div className="min-w-0 flex-1 basis-64">
            <h2 className="text-lg font-semibold wrap-anywhere">
              Plan the first campaign for {product.name}
            </h2>
            <p className={"mt-1 " + muted}>
              Get a shortlist of free directories or pick your own. Review the
              requirements before saving.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href={DIRECTORIES_PATH} className="member-link">
              Browse guides
            </Link>
            {create}
          </div>
        </section>
      </>
    )
  const { snapshot, targets, state, canCancel } = campaign
  const pending = state === "pending"
  return (
    <>
      {heading}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Choice
            label="Campaign"
            value={campaign.id}
            options={campaigns.map(
              (c, i) =>
                [
                  c.id,
                  "Campaign " +
                    (campaigns.length - i) +
                    " · " +
                    dateLabel(c.createdAt) +
                    (c.state === "cancelled" ? " · Cancelled" : ""),
                ] as const,
            )}
            onChange={(id) =>
              router.replace(base + "?campaign=" + id, { scroll: false })
            }
          />
          <span
            role="status"
            className="member-status"
            data-status={pending ? "scheduled" : "archived"}
          >
            {pending && !canCancel ? "In progress" : labels[state]}
          </span>
        </div>
        {canCancel && (
          <CancelCampaign
            key={campaign.id}
            campaign={campaign}
            campaignAction={campaignAction}
          />
        )}
      </div>
      <SavedInbox
        key={campaign.id + campaign.updatedAt.toISOString() + canCancel}
        campaign={campaign}
        canStoreInbox={canStoreInbox}
        inboxAction={inboxAction}
      />
      <section className="member-panel">
        <div className="space-y-1 px-4 py-4 sm:px-5">
          <h2 className="font-semibold">
            {campaign.mode === "automatic" ? "Automatic" : "Manual"} selection
          </h2>
          {state === "cancelled" && (
            <p className={muted}>
              Cancelled {dateLabel(campaign.updatedAt)}. These directories are
              available for a new campaign.
            </p>
          )}
        </div>
        <Table className="border-t [&_td]:px-3 [&_td]:py-3 sm:[&_td]:px-5 [&_th]:bg-[#f7faf8] [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-xs [&_th]:font-semibold [&_th]:text-[#526964] sm:[&_th]:px-5">
          <TableHeader>
            <TableRow>
              <TableHead>Directory</TableHead>
              <TableHead className="hidden md:table-cell">Method</TableHead>
              <TableHead className="hidden md:table-cell">
                Link or badge
              </TableHead>
              <TableHead className="text-right whitespace-nowrap">
                DR<span className="max-md:sr-only"> at selection</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {targets.map(
              ({
                directory: item,
                id,
                execution,
                outcome,
                receiptUrl,
                submittedAt,
              }) => {
                const method = item.instructionsOnly
                  ? "Follow guide"
                  : methodLabels[item.method]
                const link =
                  item.reciprocal === "required" ? "Required" : "Not required"
                return (
                  <TableRow key={id} className="border-t hover:bg-[#fafcfb]">
                    <TableCell>
                      <Link
                        href={directoryPath(item.slug)}
                        className="hover:text-primary"
                      >
                        <Identity name={item.name} logo={item.logo}>
                          <p className="hidden text-xs font-normal text-[#526964] md:block">
                            {item.domain}
                          </p>
                        </Identity>
                      </Link>
                      {execution && execution !== "pending" && (
                        <p className="mt-1 text-xs text-[#526964]">
                          {execution === "skipped"
                            ? "Skipped · credit returned"
                            : submittedAt
                              ? dateLabel(submittedAt) + " · " + outcome
                              : execution === "cancelled"
                                ? "Cancelled"
                                : execution === "queued"
                                  ? "Queued"
                                  : execution}
                          {receiptUrl && (
                            <>
                              {" "}
                              ·{" "}
                              <a
                                className="member-link"
                                target="_blank"
                                rel="noopener noreferrer"
                                href={receiptUrl}
                              >
                                Receipt
                              </a>
                            </>
                          )}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-[#526964] md:hidden">
                        {method} ·{" "}
                        {link === "Required"
                          ? "Link or badge required"
                          : "No link required"}
                      </p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {method}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {link}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {item.rating === null ? "—" : Math.round(item.rating)}
                    </TableCell>
                  </TableRow>
                )
              },
            )}
          </TableBody>
        </Table>
        <Disclosure
          key={campaign.id}
          className="border-t p-4 text-sm sm:px-5"
          summary="Saved product details"
        >
          <div className="mt-3 space-y-2 wrap-anywhere">
            <p>
              {snapshot.name} · {snapshot.websiteUrl}
            </p>
            <p className="font-medium">{snapshot.tagline}</p>
            <p className="whitespace-pre-wrap">{snapshot.description}</p>
          </div>
        </Disclosure>
      </section>
      {canCancel && (
        <RequestAssistance
          key={campaign.updatedAt.toISOString()}
          campaign={campaign}
          available={available}
          approvalAction={approvalAction}
        />
      )}
    </>
  )
}
