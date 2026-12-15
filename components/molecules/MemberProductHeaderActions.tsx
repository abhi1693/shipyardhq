"use client"

import { Button } from "@/components/atoms/button"
import Link from "next/link"
import { ArrowRight, ExternalLink, Pencil, Trash2 } from "lucide-react"
import { ListingBadgeButton } from "@/components/molecules/ListingBadgeButton"
import { productPath } from "@/lib/routes"

const secondary =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border bg-white px-3 text-sm font-medium hover:bg-accent"

export default function MemberProductHeaderActions({
  publishedSlug,
  celebrate,
  publishPath,
  editPath,
  deletePath,
  className,
}: {
  publishedSlug?: string
  celebrate?: boolean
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
