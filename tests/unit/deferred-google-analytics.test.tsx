import { afterEach, describe, expect, it, vi } from "vitest"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"

import { DeferredGoogleAnalytics } from "@/components/analytics/DeferredGoogleAnalytics"
import { trackDiscovery } from "@/lib/analytics/discoveryEvents"

const GA_ID = "G-TEST123"

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

interface AnalyticsTestWindow extends Window {
  dataLayer?: IArguments[]
  gtag?: (...args: [string, ...unknown[]]) => void
}

function queryGaScript() {
  return document.querySelector<HTMLScriptElement>(
    `script[data-shipyard-ga="${GA_ID}"]`,
  )
}

describe("DeferredGoogleAnalytics", () => {
  let root: Root | null = null
  let container: HTMLDivElement | null = null

  afterEach(() => {
    if (root) {
      act(() => {
        root?.unmount()
      })
      root = null
    }
    container?.remove()
    container = null

    document
      .querySelectorAll("script[data-shipyard-ga]")
      .forEach((script) => script.remove())

    const analyticsWindow = window as AnalyticsTestWindow
    delete analyticsWindow.dataLayer
    delete analyticsWindow.gtag
    delete (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`]
    vi.restoreAllMocks()
  })

  function renderDeferredGoogleAnalytics() {
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)

    act(() => {
      root?.render(<DeferredGoogleAnalytics gaId={GA_ID} />)
    })
  }

  it("waits for user interaction before injecting gtag", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("loading")

    renderDeferredGoogleAnalytics()

    expect(queryGaScript()).toBeNull()

    act(() => {
      window.dispatchEvent(new Event("load"))
    })

    expect(queryGaScript()).toBeNull()

    act(() => {
      window.dispatchEvent(new Event("pointerdown"))
    })

    const script = queryGaScript()
    expect(script).not.toBeNull()
    expect(script).toHaveAttribute(
      "src",
      `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`,
    )
    expect(script?.async).toBe(true)

    const analyticsWindow = window as AnalyticsTestWindow
    expect(analyticsWindow.dataLayer).toHaveLength(2)
    expect(Object.prototype.toString.call(analyticsWindow.dataLayer?.[0])).toBe(
      "[object Arguments]",
    )
    expect(analyticsWindow.dataLayer?.[0]?.[0]).toBe("js")
    expect(analyticsWindow.dataLayer?.[1]?.[0]).toBe("config")
    expect(analyticsWindow.dataLayer?.[1]?.[1]).toBe(GA_ID)
  })

  it("loads on pagehide even without prior interaction", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete")

    renderDeferredGoogleAnalytics()

    expect(queryGaScript()).toBeNull()

    act(() => {
      window.dispatchEvent(new Event("pagehide"))
    })

    expect(queryGaScript()).not.toBeNull()
  })

  it("queues first-use discovery events after config and honors subsequent opt-out", () => {
    renderDeferredGoogleAnalytics()
    const win = window as AnalyticsTestWindow
    trackDiscovery({ name: "ai_search_open" })
    trackDiscovery({
      name: "ai_chat_message",
      params: { input_method: "suggested", turn_number: 1 },
    })
    expect(
      win.dataLayer?.map((command) => Array.from(command).slice(0, 2)),
    ).toEqual([
      ["js", expect.any(Date)],
      ["config", GA_ID],
      ["event", "ai_search_open"],
      ["event", "ai_chat_message"],
    ])
    expect(win.dataLayer?.[3]?.[2]).toEqual({
      input_method: "suggested",
      turn_number: 1,
      send_to: GA_ID,
    })
    ;(window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] =
      true
    trackDiscovery({ name: "ai_chat_open" })
    expect(win.dataLayer).toHaveLength(4)
  })

  it("respects the ga-disable flag", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete")
    ;(window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] =
      true

    renderDeferredGoogleAnalytics()

    trackDiscovery({ name: "ai_search_open" })
    expect(queryGaScript()).toBeNull()
    expect((window as AnalyticsTestWindow).dataLayer).toBeUndefined()
  })
})
