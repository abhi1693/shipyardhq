"use client"

import { useState, useTransition } from "react"
import { Trash2 } from "lucide-react"
import { deleteProductDraftAction } from "@/actions/product-drafts/actions"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog"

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
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const label = title ? `Delete draft for ${title}` : "Delete draft"
  function confirm() {
    setError("")
    startTransition(async () => {
      const response = await deleteProductDraftAction(draftId, editor)
      if (response.error) setError(response.error)
      else setOpen(false)
    })
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) {
          setOpen(next)
          setError("")
        }
      }}
    >
      <DialogTrigger asChild>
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
      </DialogTrigger>
      <DialogContent
        className="rounded-md sm:max-w-sm"
        showCloseButton={!pending}
      >
        <DialogHeader className="text-left">
          <DialogTitle>Delete draft?</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            This permanently deletes the draft
            {title && (
              <>
                {" "}
                for <strong className="text-foreground">{title}</strong>
              </>
            )}
            {editor ? " and any unsaved changes" : ""}. You can’t undo this.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={pending}>
              Keep draft
            </Button>
          </DialogClose>
          <Button
            type="button"
            className="rounded-md bg-red-700 text-white hover:bg-red-800"
            disabled={pending}
            onClick={confirm}
          >
            {pending ? "Deleting…" : "Delete draft"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
