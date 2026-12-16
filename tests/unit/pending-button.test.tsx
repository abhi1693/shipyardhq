import { act } from "react"
import { createRoot } from "react-dom/client"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import { Button } from "@/components/atoms/button"

it("reserves both labels but only exposes the current action and blocks repeats", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const view = within(host)
  const click = vi.fn()
  function render(pending: boolean) {
    act(() =>
      root.render(
        <Button
          pending={pending}
          pendingLabel="Saving…"
          disabled={false}
          onClick={click}
        >
          Save changes
        </Button>,
      ),
    )
  }
  try {
    render(false)
    const button = view.getByRole("button", { name: "Save changes" })
    expect(button).not.toHaveAttribute("data-shimmer")
    const widthSlot = button.querySelector(".inline-grid")
    expect(widthSlot?.childElementCount).toBe(2)
    render(true)
    expect(view.getByRole("button", { name: "Saving…" })).toBe(button)
    expect(button.querySelector(".inline-grid")).toBe(widthSlot)
    expect(button).toHaveAttribute("data-shimmer")
    expect(button).toHaveAttribute("aria-busy", "true")
    expect(button).toBeDisabled()
    button.click()
    expect(click).not.toHaveBeenCalled()
    render(false)
    expect(button).toHaveAccessibleName("Save changes")
    expect(button).not.toHaveAttribute("data-shimmer")
    expect(button).toBeEnabled()
    button.click()
    expect(click).toHaveBeenCalledOnce()
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})
