"use client"

import { useState, useTransition } from "react"
import { CalendarClock, LoaderCircle } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { LaunchCalendar } from "@/components/atoms/date-picker"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog"
import { updateProductLaunch } from "@/actions/member/products/launch"
import {
  earliestLaunchDay,
  formatLaunchDay,
  formatLaunchWeek,
  type LaunchSummary,
} from "@/lib/products/launch"

export function ProductLaunchPanel({
  productId,
  launch,
}: {
  productId: string
  launch: LaunchSummary
}) {
  const { today, lastLaunch, scheduled, paid, hasCredit } = launch
  const min = earliestLaunchDay(today, lastLaunch)
  const [day, setDay] = useState(scheduled ?? min)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  if (!scheduled && !hasCredit) return null

  function save(date: string | null) {
    setError("")
    startTransition(async () => {
      try {
        const result = await updateProductLaunch(productId, scheduled, date)
        if (result.error) setError(result.error)
        else setOpen(false)
      } catch {
        setError("We couldn’t update the launch. Refresh and try again.")
      }
    })
  }

  return (
    <section data-launch-booking className="member-panel space-y-3 p-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-tight">
          <CalendarClock size={18} className="text-primary" aria-hidden />
          {scheduled
            ? paid
              ? "Scheduled relaunch"
              : "Scheduled launch"
            : "Paid relaunch"}
        </h2>
        {(!scheduled || scheduled > today) && (
          <Dialog
            open={open}
            onOpenChange={(next) => {
              if (pending) return
              setOpen(next)
              if (next) {
                setDay(scheduled ?? min)
                setError("")
              }
            }}
          >
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                {scheduled ? "Change date" : "Choose date"}
              </Button>
            </DialogTrigger>
            <DialogContent className="date-picker-dialog launch-dialog">
              <DialogTitle>
                {scheduled ? "Change launch date" : "Schedule your relaunch"}
              </DialogTitle>
              <DialogDescription>
                {paid || hasCredit
                  ? "Your payment covers one relaunch for this product."
                  : "Your listing stays private until the new date."}
              </DialogDescription>
              <LaunchCalendar
                today={today}
                min={min}
                value={day}
                onChange={setDay}
              />
              <p className="text-center text-sm text-[#526964]" role="status">
                Launch week · {formatLaunchWeek(day)} UTC
              </p>
              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}
              <Button
                type="button"
                className="member-primary"
                disabled={pending || scheduled === day}
                onClick={() => save(day)}
              >
                {pending && (
                  <LoaderCircle className="animate-spin" aria-hidden />
                )}
                {day === today
                  ? "Launch today"
                  : "Schedule for " + formatLaunchDay(day)}
              </Button>
              {scheduled && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => save(null)}
                >
                  {paid ? "Remove date and keep credit" : "Return to draft"}
                </Button>
              )}
            </DialogContent>
          </Dialog>
        )}
      </div>
      {scheduled ? (
        <div>
          <p className="font-medium">
            {scheduled <= today
              ? "Launching now"
              : formatLaunchDay(scheduled) + " · 00:00 UTC"}
          </p>
          <p className="mt-1 text-sm leading-5 text-[#526964]">
            Launch week · {formatLaunchWeek(scheduled)}
          </p>
          {!lastLaunch && (
            <p className="mt-2 text-sm text-[#526964]">Private until launch.</p>
          )}
        </div>
      ) : (
        <p className="text-sm text-[#526964]">
          You have a paid relaunch ready to schedule.
        </p>
      )}
    </section>
  )
}
