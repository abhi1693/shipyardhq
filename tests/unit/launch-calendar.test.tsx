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

it("disables both Today and its calendar cell after a launch, leaving the next day open", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  const root = createRoot(host)
  const onChange = vi.fn()
  try {
    act(() =>
      root.render(
        <LaunchCalendar
          today="2026-12-17"
          earliestDay="2026-12-18"
          value="2026-12-18"
          onChange={onChange}
        />,
      ),
    )
    const shortcut = host.querySelector<HTMLButtonElement>(
      "button[aria-pressed]",
    )!
    const today = host.querySelector<HTMLButtonElement>(
      '[data-day="2026-12-17"] button',
    )!
    expect(shortcut.disabled).toBe(true)
    expect(today.disabled).toBe(true)
    act(() => {
      fireEvent.click(shortcut)
      fireEvent.click(today)
    })
    expect(onChange).not.toHaveBeenCalled()
    expect(host.querySelector(".rdp-selected")?.getAttribute("data-day")).toBe(
      "2026-12-18",
    )
    act(() =>
      fireEvent.click(host.querySelector('[data-day="2026-12-19"] button')!),
    )
    expect(onChange).toHaveBeenCalledWith("2026-12-19")
  } finally {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  }
})
