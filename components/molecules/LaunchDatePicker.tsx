"use client"

import { useState } from "react"
import { CalendarDays, ChevronDown } from "lucide-react"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog"
import { LaunchCalendar } from "@/components/atoms/date-picker"
import { formatLaunchDay, formatLaunchWeek } from "@/lib/products/launch"

export function LaunchDatePicker({
  today,
  value,
  onChange,
  disabled,
}: {
  today: string
  value: string
  onChange: (day: string) => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [day, setDay] = useState(value)
  const label = (value === today ? "Today · " : "") + formatLaunchDay(value)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDay(value)
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          type="button"
          disabled={disabled}
          aria-label={"Launch date, " + label}
          className="date-picker-trigger h-10 gap-2 px-3 text-[13px]"
        >
          <CalendarDays aria-hidden />
          <span className="mr-auto">{label}</span>
          <ChevronDown aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent className="date-picker-dialog launch-dialog">
        <DialogTitle>Choose a launch date</DialogTitle>
        <DialogDescription>
          Launch today or at midnight UTC on a future date. Each competition
          ends on Sunday.
        </DialogDescription>
        <LaunchCalendar
          today={today}
          min={today}
          value={day}
          onChange={setDay}
        />
        <div role="status" className="text-center text-sm text-[#526964]">
          Launch week · {formatLaunchWeek(day)}
        </div>
        <Button
          type="button"
          className="member-primary bg-[#245c4c] text-white"
          onClick={() => {
            onChange(day)
            setOpen(false)
          }}
        >
          Use {formatLaunchDay(day)}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
