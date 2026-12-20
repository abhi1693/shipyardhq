"use client"
import { useState, useTransition } from "react"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { changePlacement } from "@/actions/member/commerce"

export function CampaignDecision({
  id,
  review = false,
}: {
  id: string
  review?: boolean
}) {
  const [pending, start] = useTransition()
  const [error, setError] = useState("")
  const [note, setNote] = useState("")
  const [confirm, setConfirm] = useState(false)
  function decide(action: "approve" | "decline" | "cancel") {
    start(async () => {
      try {
        setError(await changePlacement(id, action, note))
      } catch {
        setError("The campaign could not be updated. Please refresh.")
      }
    })
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {review ? (
        <>
          <Input
            className="min-w-44 flex-1"
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            aria-label="Review note"
            placeholder="Reason if declining"
          />
          <Button
            variant="outline"
            pending={pending}
            disabled={!note.trim() || pending}
            onClick={() => decide("decline")}
          >
            Decline and return unit
          </Button>
          <Button
            className="member-primary"
            pending={pending}
            disabled={pending}
            onClick={() => decide("approve")}
          >
            Approve
          </Button>
        </>
      ) : confirm ? (
        <>
          <Button
            disabled={pending}
            variant="ghost"
            onClick={() => setConfirm(false)}
          >
            Keep dates
          </Button>
          <Button
            disabled={pending}
            pending={pending}
            variant="outline"
            onClick={() => decide("cancel")}
          >
            Cancel and return unit
          </Button>
        </>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setConfirm(true)}>
          Cancel booking
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
