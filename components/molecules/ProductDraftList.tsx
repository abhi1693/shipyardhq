import { MEMBER_PRODUCTS_PATH } from "@/lib/routes"
import { FilePenLine } from "lucide-react"
import Link from "next/link"
import { DeleteDraftButton } from "@/components/molecules/DeleteDraftButton"
import {
  productDraftStepPath,
  type ProductDraftStep,
} from "@/lib/productWizard/draft"

export type ProductDraftSummary = {
  id: string
  title: string
  updated: string
  step: ProductDraftStep
}

export function ProductDraftList({
  drafts,
  heading = "Drafts",
}: {
  drafts: ProductDraftSummary[]
  heading?: string
}) {
  if (!drafts.length) return null
  return (
    <section className="member-panel">
      <div className="member-panel-heading">
        <h2>{heading}</h2>
        <Link
          className="member-link"
          href={MEMBER_PRODUCTS_PATH + "?status=draft"}
        >
          All drafts
        </Link>
      </div>
      <ul>
        {drafts.map((draft) => (
          <li className="member-listing" key={draft.id}>
            <Link
              className="flex min-w-0 flex-1 items-center gap-3 hover:underline"
              href={productDraftStepPath("member", draft.id, draft.step)}
            >
              <span className="hidden size-10 shrink-0 place-items-center rounded-lg border border-[#dce6df] bg-[#f6f9f7] text-[#245c4c] sm:grid">
                <FilePenLine size={17} aria-hidden />
              </span>
              <span className="mr-auto min-w-0">
                <strong className="block truncate text-sm font-semibold">
                  {draft.title}
                </strong>
                <span className="block text-xs text-balance text-[#526964]">
                  <span className="max-sm:sr-only">Updated </span>
                  {draft.updated}
                </span>
              </span>
              <span className="member-link">Resume</span>
            </Link>
            <DeleteDraftButton draftId={draft.id} title={draft.title} />
          </li>
        ))}
      </ul>
    </section>
  )
}
