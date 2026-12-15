"use client"

import {
  useRef,
  useState,
  useTransition,
  type ReactElement,
  type ReactNode,
} from "react"
import { unstable_rethrow } from "next/navigation"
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

export function DeleteConfirmation({
  trigger,
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  action,
  initiallyOpen = false,
  onClose,
}: {
  trigger: ReactElement
  title: string
  children: ReactNode
  confirmLabel: string
  cancelLabel?: string
  action: () => Promise<{ error: string | null }>
  initiallyOpen?: boolean
  onClose?: () => void
}) {
  const [open, setOpen] = useState(initiallyOpen)
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const cancel = useRef<HTMLButtonElement>(null)

  function changeOpen(next: boolean) {
    setOpen(next)
    setError("")
    if (!next) onClose?.()
  }

  function confirm() {
    setError("")
    startTransition(async () => {
      try {
        const response = await action()
        if (response.error) setError(response.error)
        else changeOpen(false)
      } catch (error) {
        unstable_rethrow(error)
        setError(
          "We couldn’t confirm deletion. Refresh to check before trying again.",
        )
      }
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) changeOpen(next)
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="sm:max-w-md"
        showCloseButton={!pending}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          cancel.current?.focus()
        }}
      >
        <DialogHeader className="text-left">
          <DialogTitle className="pr-8 leading-snug wrap-anywhere">
            {title}
          </DialogTitle>
          <DialogDescription
            inert={pending}
            className="leading-6 wrap-anywhere"
          >
            {children}
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button
              ref={cancel}
              type="button"
              variant="outline"
              disabled={pending}
            >
              {cancelLabel}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            className="bg-red-700 text-white hover:bg-red-800"
            disabled={pending}
            onClick={confirm}
          >
            {pending ? "Deleting…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
