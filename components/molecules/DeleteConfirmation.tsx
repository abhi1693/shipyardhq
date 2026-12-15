"use client"

import {
  useRef,
  useState,
  useTransition,
  type ReactElement,
  type ReactNode,
} from "react"
import { LoaderCircle, Trash2 } from "lucide-react"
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
  subtitle,
  icon,
  description,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  action,
  initiallyOpen = false,
  onClose,
}: {
  trigger: ReactElement
  title: string
  subtitle?: string
  icon: ReactNode
  description: string
  children?: ReactNode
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
        className="max-w-[29rem] scroll-pb-20 grid-cols-1 gap-0 bg-white p-0 text-[#182e33] [--border:#dbe5df] sm:max-w-[29rem]"
        showCloseButton={!pending}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          cancel.current?.focus()
        }}
      >
        <DialogHeader className="min-w-0 gap-3 p-4 text-left sm:gap-4 sm:p-6 [@media(max-height:360px)]:py-3">
          <div className="flex items-start gap-2.5 sm:gap-3">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg border bg-[#f7faf8] text-[#245c4c] sm:size-12"
            >
              {icon}
            </span>
            <DialogTitle className="min-w-0 self-center text-[17px] tracking-tight wrap-anywhere sm:text-xl">
              {title}{" "}
              {subtitle && (
                <span className="mt-0.5 block text-sm font-normal tracking-normal text-[#526964]">
                  {subtitle}
                </span>
              )}
            </DialogTitle>
          </div>
          <DialogDescription
            asChild
            inert={pending}
            className="leading-6 text-pretty wrap-anywhere text-[#425852]"
          >
            <div className="grid gap-3 sm:gap-4">
              <p>
                {description}{" "}
                <strong className="block font-semibold text-[#182e33]">
                  You can’t undo this.
                </strong>
              </p>
              {children}
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sticky bottom-0 flex-row flex-wrap justify-end gap-3 border-t bg-[#f7faf8] px-4 py-3 sm:px-6 sm:[@media(min-height:361px)]:py-4">
          {error && (
            <p
              role="alert"
              className="basis-full text-sm wrap-anywhere text-red-800"
            >
              {error}
            </p>
          )}
          <DialogClose asChild>
            <Button
              ref={cancel}
              type="button"
              variant="outline"
              className="h-10 flex-auto border-[#cfdfd6] bg-white text-[#182e33] hover:bg-[#edf5f0] sm:flex-none"
              disabled={pending}
            >
              {cancelLabel}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            className="relative h-10 flex-auto bg-red-700 px-3 font-semibold text-white hover:bg-red-800 disabled:bg-[#914747] disabled:opacity-100 sm:flex-none sm:px-4"
            disabled={pending}
            aria-busy={pending}
            onClick={confirm}
          >
            <span
              aria-hidden={pending}
              className="inline-flex items-center gap-2 aria-hidden:invisible"
            >
              <Trash2 aria-hidden />
              {confirmLabel}
            </span>
            {pending && (
              <span className="absolute inset-0 flex items-center justify-center gap-2">
                <LoaderCircle
                  aria-hidden
                  className="motion-safe:animate-spin"
                />
                Deleting…
              </span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
