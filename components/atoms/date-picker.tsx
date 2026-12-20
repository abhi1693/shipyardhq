"use client"

import { useId, useState } from "react"
import { format, isValid, parseISO } from "date-fns"
import { CalendarDays } from "lucide-react"
import { DayPicker } from "react-day-picker"
import { Button } from "./button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./dialog"
import { Input } from "./input"
import { launchDay } from "@/lib/products/launch"
import { cn } from "@/lib/utils"
import "react-day-picker/style.css"
import "./date-picker.css"

type DatePickerProps = {
  id: string
  label: string
  value: string
  onValueChange: (value: string) => void
  includeTime?: boolean
  className?: string
}

function parseDate(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return undefined
  const date = parseISO(text)
  return isValid(date) && date.getFullYear() > 0 ? date : undefined
}

export function DatePicker({
  id,
  label,
  value,
  onValueChange,
  includeTime,
  className,
}: DatePickerProps) {
  const inputId = useId()
  const [open, setOpen] = useState(false)
  const [day, setDay] = useState("")
  const [time, setTime] = useState("")
  const [month, setMonth] = useState<Date>()
  const selected = parseDate(day)
  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time)

  function toggle(next: boolean) {
    if (next) {
      const [date = "", clock = "00:00"] = value.split("T")
      setDay(date)
      setTime(clock)
      setMonth(parseDate(date) ?? new Date())
    }
    setOpen(next)
  }

  function changeDate(next: string) {
    setDay(next)
    const date = parseDate(next)
    if (date) setMonth(date)
  }

  function commit(next: string) {
    onValueChange(next)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className={cn("date-picker-trigger", className)}
          aria-label={`${label}: ${value || "Choose date"}`}
        >
          <span>{value ? value.replace("T", " · ") : "Choose date"}</span>
          <CalendarDays aria-hidden size={16} />
        </Button>
      </DialogTrigger>
      <DialogContent className="date-picker-dialog">
        <DialogTitle>{label}</DialogTitle>
        <DialogDescription className="sr-only">
          Select a day on the calendar or enter a date below.
        </DialogDescription>
        <DayPicker
          mode="single"
          month={month}
          onMonthChange={setMonth}
          selected={selected}
          onSelect={(date) => {
            if (date) changeDate(format(date, "yyyy-MM-dd"))
          }}
        />
        <div className="flex gap-3">
          <label className="min-w-0 flex-1 text-sm" htmlFor={inputId}>
            Date
            <Input
              id={inputId}
              placeholder="YYYY-MM-DD"
              value={day}
              onChange={(e) => changeDate(e.target.value)}
            />
          </label>
          {includeTime && (
            <label className="w-24 text-sm" htmlFor={inputId + "-time"}>
              Time (24h)
              <Input
                id={inputId + "-time"}
                placeholder="HH:mm"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
          )}
        </div>
        <div className="flex justify-between gap-3">
          <Button type="button" variant="ghost" onClick={() => commit("")}>
            Clear
          </Button>
          <Button
            type="button"
            disabled={!selected || Boolean(includeTime && !validTime)}
            onClick={() => commit(includeTime ? day + "T" + time : day)}
          >
            Apply
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Launch dates follow UTC even when the member is in another time zone.
export function LaunchCalendar({
  today,
  earliestDay = today,
  openings,
  value,
  onChange,
}: {
  today: string
  earliestDay?: string
  openings?: string[]
  value: string
  onChange: (day: string) => void
}) {
  const [month, setMonth] = useState(() => new Date(value))
  function select(day: string) {
    if (day < earliestDay || (openings && !openings.includes(day))) return
    setMonth(new Date(day))
    onChange(day)
  }
  return (
    <div className="launch-calendar">
      {!openings && (
        <div className="mb-2 flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={today < earliestDay}
            aria-pressed={value === today}
            onClick={() => select(today)}
          >
            Today
          </Button>
        </div>
      )}
      <DayPicker
        mode="single"
        required
        timeZone="UTC"
        weekStartsOn={1}
        today={new Date(today)}
        selected={new Date(value)}
        month={month}
        onMonthChange={setMonth}
        startMonth={new Date(earliestDay)}
        endMonth={
          openings?.length ? new Date(openings[openings.length - 1]) : undefined
        }
        disabled={
          openings
            ? (date) => !openings.includes(launchDay(date))
            : { before: new Date(earliestDay) }
        }
        showOutsideDays
        onSelect={(date) => select(launchDay(date))}
      />
    </div>
  )
}
