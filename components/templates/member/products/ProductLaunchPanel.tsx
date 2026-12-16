"use client"

import { navigateDocument } from "@/lib/ui/navigateDocument"
import { useState, useTransition } from "react"
import Link from "next/link"
import { ArrowUpRight, CalendarClock } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { LaunchCalendar } from "@/components/atoms/date-picker"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog"
import {
  checkoutProductRelaunch,
  updateProductLaunch,
} from "@/actions/member/products/launch"
import { formatPricingOfferPrice } from "@/lib/pricing/offer"
import { weeklyLeaderboardPath } from "@/lib/routes"
import { getIsoWeekYearAndNumber } from "@/lib/server/leaderboard/weeks"
import {
  earliestLaunchDay,
  formatLaunchDay,
  formatLaunchWeek,
  type LaunchSummary,
} from "@/lib/products/launch"

type LaunchOptions = {
  productId: string
  launch: LaunchSummary
  price: number | null
  published: boolean
}

export function ProductLaunchPanel(props: LaunchOptions) {
  const { launch, price, published } = props
  const { today, lastLaunch, lastPublicLaunch, scheduled, paid, hasCredit } =
    launch
  const upcoming = scheduled || hasCredit
  const activeWeek =
    lastPublicLaunch && earliestLaunchDay(today, lastPublicLaunch) > today
  const nextWeek = earliestLaunchDay(today, lastLaunch) > today
  const lastWeek =
    lastPublicLaunch && getIsoWeekYearAndNumber(new Date(lastPublicLaunch))
  const title = scheduled
    ? paid
      ? "Scheduled relaunch"
      : "Scheduled launch"
    : hasCredit
      ? "Paid relaunch"
      : activeWeek && published
        ? "Launching this week"
        : "Relaunch product"

  return (
    <section
      data-launch-booking={Boolean(upcoming) || !published || undefined}
      className="member-panel space-y-3 p-5 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-tight">
          <CalendarClock size={18} className="text-primary" aria-hidden />
          {title}
        </h2>
        {(!scheduled || scheduled > today) && (upcoming || price) && (
          <LaunchDialog {...props} />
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
          <p className="mt-2 text-sm text-[#526964]">
            {published ? "Your listing stays public." : "Private until launch."}
          </p>
        </div>
      ) : hasCredit ? (
        <p className="text-sm text-[#526964]">
          Choose a new date at no extra charge.
        </p>
      ) : (
        <div className="space-y-2 text-sm leading-5 text-[#526964]">
          {lastWeek && published && (
            <Link
              href={weeklyLeaderboardPath(lastWeek.year, lastWeek.week)}
              className="member-link inline-flex items-center gap-1"
            >
              {activeWeek
                ? "View weekly standings"
                : "Last launch · " + formatLaunchDay(lastPublicLaunch)}
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          )}
          {!published && <p>This website has already used its free launch.</p>}
          <p>
            {price
              ? (nextWeek
                  ? "Compete again next week"
                  : "Enter a new launch week") +
                " for " +
                formatPricingOfferPrice(price) +
                "."
              : "Paid relaunches are currently unavailable."}
          </p>
        </div>
      )}
    </section>
  )
}

function LaunchDialog({ productId, launch, price, published }: LaunchOptions) {
  const { today, lastLaunch, scheduled, paid, hasCredit } = launch
  const min = earliestLaunchDay(today, lastLaunch)
  const [day, setDay] = useState(scheduled ?? min)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const [removing, setRemoving] = useState(false)
  const buying = !scheduled && !hasCredit

  function save(date: string | null) {
    setRemoving(date === null)
    setError("")
    startTransition(async () => {
      try {
        if (buying && price && date) {
          const result = await checkoutProductRelaunch(productId, date, price)
          if ("error" in result) setError(result.error)
          else await navigateDocument(result.checkoutUrl)
          return
        }
        const result = await updateProductLaunch(productId, scheduled, date)
        if (result.error) setError(result.error)
        else setOpen(false)
      } catch {
        setError("We couldn’t update the launch. Refresh and try again.")
      }
    })
  }

  const confirmation =
    buying && price
      ? "Continue to checkout · " + formatPricingOfferPrice(price)
      : day === today
        ? "Launch today"
        : "Schedule for " + formatLaunchDay(day)
  return (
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
          {scheduled ? "Change date" : hasCredit ? "Choose date" : "Relaunch"}
        </Button>
      </DialogTrigger>
      <DialogContent className="date-picker-dialog launch-dialog">
        <DialogTitle>
          {scheduled ? "Change launch date" : "Schedule your relaunch"}
        </DialogTitle>
        <DialogDescription>
          {buying
            ? "Pay once to compete from launch day through Sunday. Your score starts at zero."
            : paid || hasCredit
              ? "Your payment covers one relaunch for this product."
              : "Your listing stays private until the new date."}
        </DialogDescription>
        <LaunchCalendar today={today} min={min} value={day} onChange={setDay} />
        <div
          className="text-center text-sm leading-5 text-[#526964]"
          role="status"
        >
          <p className="font-medium text-[#183e35]">
            {day === today ? "Today" : formatLaunchDay(day) + " · 00:00 UTC"}
          </p>
          <p>Launch week · {formatLaunchWeek(day)} UTC</p>
          {buying && !published && day !== today && (
            <p>Private until launch.</p>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <Button
          type="button"
          className="member-primary"
          pending={pending && !removing}
          pendingLabel={buying ? "Opening checkout…" : "Updating…"}
          disabled={pending || scheduled === day}
          onClick={() => save(day)}
        >
          {confirmation}
        </Button>
        {scheduled && (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            pending={pending && removing}
            pendingLabel="Updating…"
            onClick={() => save(null)}
          >
            {paid ? "Remove date and keep credit" : "Return to draft"}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
