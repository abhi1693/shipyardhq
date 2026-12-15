"use client"

import { Trash2 } from "lucide-react"
import { deleteProductDraftAction } from "@/actions/product-drafts/actions"
import { Button } from "@/components/atoms/button"
import { DeleteConfirmation } from "@/components/molecules/DeleteConfirmation"

export function DeleteDraftButton({
  draftId,
  title,
  editor = false,
  disabled = false,
}: {
  draftId: string
  title?: string
  editor?: boolean
  disabled?: boolean
}) {
  const label = title ? `Delete draft for ${title}` : "Delete draft"
  return (
    <DeleteConfirmation
      title="Delete draft?"
      confirmLabel="Delete draft"
      cancelLabel="Keep draft"
      action={() => deleteProductDraftAction(draftId, editor)}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 rounded-md border-0 px-2 text-[#526964] hover:bg-red-50 hover:text-red-700"
          disabled={disabled}
          title={label}
          aria-label={label}
        >
          <Trash2 aria-hidden size={16} />
          {editor && <span className="hidden sm:inline">Delete draft</span>}
        </Button>
      }
    >
      This permanently deletes the draft
      {title && (
        <>
          {" "}
          for <strong className="text-foreground">{title}</strong>
        </>
      )}
      {editor ? " and any unsaved changes" : ""}. You can’t undo this.
    </DeleteConfirmation>
  )
}
