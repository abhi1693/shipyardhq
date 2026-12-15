"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/atoms/dialog"

/** Cover reloads and same-tab links, including the shared workspace navigation. */
export function UnsavedChangesDialog({
  dirty,
  discard,
}: {
  dirty: boolean
  discard: () => void
}) {
  const router = useRouter()
  const [destination, setDestination] = useState("")
  useEffect(() => {
    if (!dirty) return
    function onUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    function onLink(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.shiftKey ||
        event.metaKey ||
        event.altKey ||
        !(event.target instanceof Element)
      )
        return
      const link = event.target.closest<HTMLAnchorElement>("a[href]")
      if (
        !link ||
        (link.target && link.target !== "_self") ||
        link.hasAttribute("download") ||
        link.origin !== location.origin
      )
        return
      if (
        link.pathname === location.pathname &&
        link.search === location.search
      )
        return
      event.preventDefault()
      event.stopPropagation()
      setDestination(link.pathname + link.search + link.hash)
    }
    window.addEventListener("beforeunload", onUnload)
    document.addEventListener("click", onLink, true)
    return () => {
      window.removeEventListener("beforeunload", onUnload)
      document.removeEventListener("click", onLink, true)
    }
  }, [dirty])
  return (
    <Dialog
      open={Boolean(dirty && destination)}
      onOpenChange={(open) => {
        if (!open) setDestination("")
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Discard unsaved changes?</DialogTitle>
          <DialogDescription>
            Your last saved version will stay in place.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Keep editing
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            className="bg-red-700 hover:bg-red-800"
            onClick={() => {
              setDestination("")
              discard()
              router.push(destination)
            }}
          >
            Discard changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
