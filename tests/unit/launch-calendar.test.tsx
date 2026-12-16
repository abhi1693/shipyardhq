import { act, useState } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import { LaunchCalendar } from "@/components/atoms/date-picker"

it("highlights one UTC date and allows today or a later day in the same week", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  const root = createRoot(host)
  const today = "2026-12-17"
  function Calendar() {
    const [day, setDay] = useState(today)
    return <LaunchCalendar today={today} value={day} onChange={setDay} />
  }
  const button = (day: string) =>
    host.querySelector<HTMLButtonElement>(`[data-day="${day}"] button`)!
  try {
    act(() => root.render(<Calendar />))
    expect(button("2026-12-16").disabled).toBe(true)
    expect(button(today).disabled).toBe(false)
    expect(host.querySelectorAll(".rdp-selected")).toHaveLength(1)
    act(() => fireEvent.click(button("2026-12-18")))
    expect(host.querySelector(".rdp-selected")?.getAttribute("data-day")).toBe(
      "2026-12-18",
    )
    expect(host.querySelector(".launch-week")).toBeNull()
    act(() => fireEvent.click(button(today)))
    expect(host.querySelector(".rdp-selected")?.getAttribute("data-day")).toBe(
      today,
    )
  } finally {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  }
})
