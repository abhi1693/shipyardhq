"use client"

import { Button } from "@/components/atoms/button"
import Link from "next/link"
import { ArrowRight, ExternalLink, Pencil, Trash2 } from "lucide-react"
import { ListingBadgeButton } from "@/components/molecules/ListingBadgeButton"
import { DeleteConfirmation } from "@/components/molecules/DeleteConfirmation"
import { BillingPortalButton } from "@/components/molecules/SubscriptionRecoveryNotice"
import { productPath } from "@/lib/routes"

const secondary =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border bg-white px-3 text-sm font-medium hover:bg-accent"

export default function MemberProductHeaderActions({
  publishedSlug,
  celebrate,
  publishPath,
  editPath,
  deletion,
  className,
}: {
  publishedSlug?: string
  celebrate?: boolean
  publishPath?: string
  editPath: string
  deletion?: {
    name: string
    hasSubscription: boolean
    initiallyOpen?: boolean
    action: () => Promise<{ error: string }>
  }
  className?: string
}) {
  return (
    <div role="group" aria-label="Product actions" className={className}>
      {publishPath && (
        <Button asChild size="auto" className="member-primary">
          <Link href={publishPath}>
            Finish publishing <ArrowRight aria-hidden />
          </Link>
        </Button>
      )}
      {publishedSlug && (
        <Button asChild variant="outline" size="auto" className={secondary}>
          <Link
            href={productPath(publishedSlug)}
            target="_blank"
            rel="noopener noreferrer"
          >
            View listing <ExternalLink aria-hidden />
          </Link>
        </Button>
      )}
      <Button
        asChild
        size="auto"
        variant={publishPath ? "outline" : "default"}
        className={publishPath ? secondary : "member-primary"}
      >
        <Link href={editPath}>
          <Pencil aria-hidden />
          Edit listing
        </Link>
      </Button>
      {publishedSlug && (
        <ListingBadgeButton
          slug={publishedSlug}
          celebrate={celebrate}
          className={secondary}
        />
      )}
      {deletion && (
        <DeleteConfirmation
          title={`Delete ${deletion.name}?`}
          confirmLabel="Delete product"
          action={deletion.action}
          initiallyOpen={deletion.initiallyOpen}
          onClose={() => {
            if (!deletion.initiallyOpen) return
            const url = new URL(window.location.href)
            url.searchParams.delete("delete")
            window.history.replaceState(null, "", url.href)
          }}
          trigger={
            <Button
              type="button"
              variant="outline"
              size="auto"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-red-200 bg-white px-3 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              <Trash2 aria-hidden />
              Delete product
            </Button>
          }
        >
          This permanently removes the listing, its media and its traffic
          history. You can’t undo this.
          {deletion.hasSubscription && (
            <span className="mt-3 grid justify-items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-950">
              Deleting this product won’t cancel recurring charges. Manage your
              subscription in Billing first.
              <BillingPortalButton>Manage subscription</BillingPortalButton>
            </span>
          )}
        </DeleteConfirmation>
      )}
    </div>
  )
}
