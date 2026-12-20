import { afterEach, expect, it, vi } from "vitest"
import { navigateDocument } from "@/lib/ui/navigateDocument"

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function browser() {
  vi.useFakeTimers()
  const page = Object.assign(new EventTarget(), {
    location: { assign: vi.fn() },
    navigation: new EventTarget(),
    clearTimeout,
    setTimeout,
  })
  vi.stubGlobal("window", page)
  return page
}

it("waits for the document to leave and releases the action when navigation is stopped", async () => {
  const page = browser()
  const finished = vi.fn()
  const request = new AbortController()
  page.location.assign.mockImplementationOnce(() => {
    page.navigation.dispatchEvent(
      Object.assign(new Event("navigate"), { signal: request.signal }),
    )
  })
  const first = navigateDocument("/next").then(finished)
  expect(page.location.assign).toHaveBeenCalledWith("/next")
  page.dispatchEvent(new Event("pageshow"))
  await vi.advanceTimersByTimeAsync(1000)
  expect(finished).not.toHaveBeenCalled()
  request.abort()
  await first
  expect(finished).toHaveBeenCalledOnce()
  const second = navigateDocument("/next")
  page.dispatchEvent(new Event("pagehide"))
  await second
  expect(vi.getTimerCount()).toBe(0)
})

it("cleans up blocked requests and releases a stalled handoff without a navigation API", async () => {
  const page = browser()
  Reflect.deleteProperty(page, "navigation")
  page.location.assign.mockImplementationOnce(() => {
    throw new Error("blocked")
  })
  await expect(navigateDocument("/next")).rejects.toThrow("blocked")
  expect(vi.getTimerCount()).toBe(0)
  const request = navigateDocument("/next")
  await vi.advanceTimersByTimeAsync(15000)
  await request
  expect(vi.getTimerCount()).toBe(0)
})
