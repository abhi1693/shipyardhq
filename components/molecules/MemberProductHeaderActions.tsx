"use client"

import { Button } from "@/components/atoms/button"
import Link from "next/link"
import { Award, ArrowRight, ExternalLink, Pencil, Trash2 } from "lucide-react"
import { BADGE_CELEBRATION_EVENT } from "@/components/molecules/ProductBadgeCelebrationGate"

const secondary =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border bg-white px-3 text-sm font-medium hover:bg-accent"

export default function MemberProductHeaderActions({
  publicPath,
  publishPath,
  editPath,
  deletePath,
  className,
}: {
  publicPath?: string
  publishPath?: string
  editPath: string
  deletePath?: string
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
      {publicPath && (
        <Button asChild variant="outline" size="auto" className={secondary}>
          <Link href={publicPath} target="_blank" rel="noopener noreferrer">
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
      {publicPath && (
        <Button
          variant="outline"
          size="auto"
          type="button"
          className={`${secondary} cursor-pointer`}
          onClick={() =>
            window.dispatchEvent(new CustomEvent(BADGE_CELEBRATION_EVENT))
          }
        >
          <Award size={16} aria-hidden />
          Get listing badge
        </Button>
      )}
      {deletePath && (
        <Button
          asChild
          variant="outline"
          size="auto"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-red-200 bg-white px-3 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          <Link href={deletePath}>
            <Trash2 aria-hidden />
            Delete product
          </Link>
        </Button>
      )}
    </div>
  )
}
