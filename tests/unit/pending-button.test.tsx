import { act } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { createRoot } from "react-dom/client"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import { Button } from "@/components/atoms/button"
import { ButtonSkeleton } from "@/components/atoms/button.skeleton"
import CopyButton from "@/components/molecules/CopyButton"

it.each(["default", "sm", "lg", "icon", "auto"] as const)(
  "shares size and corners between the %s placeholder and button",
  (size) => {
    const host = document.createElement("div")
    host.innerHTML = renderToStaticMarkup(
      <>
        <ButtonSkeleton size={size} icon labelWidth={70} />
        <Button size={size}>
          <svg aria-hidden />
          {size !== "icon" && "Continue"}
        </Button>
      </>,
    )
    const [placeholder, button] = Array.from(host.children)
    expect(placeholder).toHaveAttribute("data-shimmer")
    expect(placeholder).toHaveAttribute("aria-hidden", "true")
    expect(placeholder).toHaveClass("rounded-[5px]")
    for (const token of button.classList) {
      if (/^(h-|size-|px-|py-|gap-|has-|rounded-)/.test(token)) {
        expect(placeholder).toHaveClass(token)
      }
    }
    expect(placeholder.querySelector("span") === null).toBe(size === "icon")
  },
)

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

it("waits for clipboard permissions, prevents repeats and restores the original action", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.useFakeTimers()
  const request = Promise.withResolvers<void>()
  const writeText = vi
    .fn()
    .mockReturnValueOnce(request.promise)
    .mockRejectedValueOnce(new Error("Blocked"))
  vi.stubGlobal("navigator", { clipboard: { writeText } })
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const fallback = vi.fn()
  try {
    act(() =>
      root.render(
        <CopyButton
          text="/products/example"
          resolveAbsolute
          onCopyFailure={fallback}
        >
          Copy link
        </CopyButton>,
      ),
    )
    const button = within(host).getByRole("button", { name: "Copy link" })
    await act(async () => button.click())
    expect(button).toHaveAttribute("data-shimmer")
    expect(button).toHaveAttribute("aria-busy", "true")
    expect(button).toBeDisabled()
    act(() => button.click())
    expect(writeText).toHaveBeenCalledOnce()
    expect(writeText).toHaveBeenCalledWith(
      location.origin + "/products/example",
    )
    await act(async () => request.resolve())
    expect(button).not.toHaveAttribute("data-shimmer")
    expect(button).toHaveAccessibleName("Copied")
    act(() => {
      vi.advanceTimersByTime(1300)
    })
    expect(button).toHaveAccessibleName("Copy link")
    await act(async () => button.click())
    expect(fallback).toHaveBeenCalledOnce()
    expect(button).toBeEnabled()
    expect(button).not.toHaveAttribute("data-shimmer")
    expect(button).toHaveAccessibleName("Copy link")
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})
