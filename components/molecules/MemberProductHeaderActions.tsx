"use client"

import Link from "next/link"
import { useTransition } from "react"
import {
  Award,
  CreditCard,
  Ellipsis,
  ExternalLink,
  Pencil,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { createBillingPortalAction } from "@/actions/member/billing/portal"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/atoms/dropdown-menu"
import { BADGE_CELEBRATION_EVENT } from "@/components/molecules/ProductBadgeCelebrationGate"

const secondary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-white px-3 text-sm font-medium hover:bg-accent"
export default function MemberProductHeaderActions({
  publicPath,
  editPath,
  deletePath,
  subscription,
}: {
  publicPath?: string
  editPath: string
  deletePath?: string
  subscription: boolean
}) {
  const [pending, start] = useTransition()
  function openPortal() {
    start(async () => {
      try {
        const result = await createBillingPortalAction()
        if (result.link) window.location.assign(result.link)
        else toast.error(result.error || "Unable to open billing portal")
      } catch {
        toast.error("Unable to open billing portal")
      }
    })
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {publicPath && (
        <Link
          href={publicPath}
          target="_blank"
          rel="noopener noreferrer"
          className={secondary}
        >
          View listing <ExternalLink size={15} />
        </Link>
      )}
      <Link href={editPath} className="member-primary">
        <Pencil size={15} />
        Edit listing
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={secondary}
          aria-label="More product actions"
          disabled={pending}
        >
          <Ellipsis size={16} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={() =>
              window.dispatchEvent(new CustomEvent(BADGE_CELEBRATION_EVENT))
            }
          >
            <Award />
            Get listing badge
          </DropdownMenuItem>
          {subscription && (
            <DropdownMenuItem onSelect={openPortal}>
              <CreditCard />
              Manage subscription
            </DropdownMenuItem>
          )}
          {deletePath && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild variant="destructive">
                <Link href={deletePath}>
                  <Trash2 />
                  Delete product
                </Link>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
