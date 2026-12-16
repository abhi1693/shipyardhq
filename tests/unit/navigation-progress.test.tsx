import { act, startTransition } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { NavigationProgress } from "@/components/molecules/NavigationProgress"
import { onRouterTransitionStart } from "@/instrumentation-client"

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>
const navigation = new EventTarget()

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "queueMicrotask"] })
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("navigation", navigation)
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  act(() => root.render(<NavigationProgress />))
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function tick(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

function navigate(overrides: Partial<NavigateEvent> = {}) {
  const request = new AbortController()
  const event = Object.assign(new Event("navigate", { cancelable: true }), {
    destination: { sameDocument: false, url: "https://example.com/tools" },
    downloadRequest: null,
    signal: request.signal,
    ...overrides,
  })
  act(() => {
    navigation.dispatchEvent(event)
    vi.runAllTicks()
  })
  return request
}

it("delays feedback and releases it when the router transition commits", async () => {
  const wait = Promise.withResolvers<void>()
  await act(async () => {
    startTransition(async () => {
      onRouterTransitionStart()
      await wait.promise
    })
  })
  tick(100)
  expect(container).toBeEmptyDOMElement()
  tick(100)
  expect(container.querySelector("[role=status]")).toHaveTextContent(
    "Loading page",
  )
  expect(container.querySelector("[data-shimmer]")).toBeTruthy()
  await act(async () => wait.resolve())
  expect(container).toBeEmptyDOMElement()
})

it("clears document progress on cancellation and history restore", () => {
  const first = navigate()
  tick(250)
  expect(container.querySelector("[data-shimmer]")).toBeTruthy()
  act(() => first.abort())
  expect(container).toBeEmptyDOMElement()
  navigate()
  tick(250)
  expect(container.querySelector("[data-shimmer]")).toBeTruthy()
  act(() => {
    window.dispatchEvent(new Event("pageshow"))
  })
  expect(container).toBeEmptyDOMElement()
})

it("skips redirects cancelled by another listener before the next render", () => {
  navigation.addEventListener("navigate", (event) => event.preventDefault(), {
    once: true,
  })
  navigate()
  tick(250)
  expect(container).toBeEmptyDOMElement()
  navigate({ signal: AbortSignal.abort() })
  tick(250)
  expect(container).toBeEmptyDOMElement()
})

it("skips quick requests, same-document changes, anchors and downloads", () => {
  const quick = navigate()
  tick(40)
  act(() => quick.abort())
  navigate({ hashChange: true })
  navigate({ downloadRequest: "badge.svg" })
  navigate({
    destination: {
      sameDocument: true,
      url: location.href,
    } as NavigationDestination,
  })
  tick(1000)
  expect(container).toBeEmptyDOMElement()
})
