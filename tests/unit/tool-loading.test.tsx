import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { fireEvent, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import { ToolImagePreview } from "@/components/organisms/tools/ToolImagePreview"
import { ImageExportPanel } from "@/components/organisms/tools/ImageExportPanel"
import { CoreWebVitalsTool } from "@/components/organisms/tools/CoreWebVitalsTool"
import {
  ComparisonSkeleton,
  SeoAuditTool,
} from "@/components/organisms/tools/SeoAuditTools"
import { resultCardSize } from "@/components/organisms/tools/ToolWorkspaceUi"
import { KeywordDensityTool } from "@/components/organisms/tools/TextAnalysisTools"
import {
  AuditSkeleton,
  ToolResultSkeleton,
  VitalsSkeleton,
} from "@/components/organisms/tools/ToolResultSkeleton"
import { ToolWorkspaceSkeleton } from "@/components/templates/public/tools/ToolWorkspaceSkeleton"
import { FREE_TOOL_SLUGS } from "@/lib/tools/types"

it("reserves an input panel for every tool without exposing fake controls", () => {
  const host = document.createElement("div")
  for (const slug of FREE_TOOL_SLUGS) {
    host.innerHTML = renderToStaticMarkup(<ToolWorkspaceSkeleton slug={slug} />)
    expect(
      host.querySelector("[inert] [data-tool-input] [data-shimmer]"),
    ).not.toBeNull()
    expect(host.querySelector("button, input, textarea")).toBeNull()
    expect(host.querySelectorAll('[role="status"]')).toHaveLength(1)
    expect(host.querySelector("[inert] #tool")).not.toBeNull()
    expect(host.querySelector("[inert] .tool-launch a")).toBeNull()
    expect(
      host.querySelector("[inert] .tool-launch [data-shimmer]"),
    ).not.toBeNull()
  }
})

it("keeps the phrase selector in a stable row with or without its hidden form control", () => {
  const host = document.createElement("div")
  host.innerHTML = renderToStaticMarkup(<KeywordDensityTool />)
  const trigger = host.querySelector("#density-phrase-size")
  expect(trigger).toHaveTextContent("Single words")
  expect(trigger?.parentElement).toHaveClass("grid", "gap-2")
})

it.each([
  [<AuditSkeleton />, "Scanning page"],
  [<AuditSkeleton pages={5} />, "Scanning pages"],
  [<ComparisonSkeleton pages={3} />, "Comparing pages"],
  [<VitalsSkeleton />, "Running PageSpeed"],
  [<ToolResultSkeleton title="Report" />, "Preparing result"],
  [<ImageExportPanel output={null} originalSize={1024} />, "Processing image"],
] as const)(
  "only announces the pending result once for %s",
  (pending, label) => {
    const host = document.createElement("div")
    host.innerHTML = renderToStaticMarkup(pending)
    expect(within(host).getByRole("status")).toHaveTextContent(label)
    expect(
      host.querySelector('[aria-busy="true"][inert] [data-shimmer]'),
    ).not.toBeNull()
    expect(host.querySelector("a,button")).toBeNull()
  },
)

it("keeps only the selected preview and releases failed or replaced images", ({
  onTestFinished,
}) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const images: HTMLImageElement[] = []
  vi.stubGlobal("Image", function () {
    const image = document.createElement("img")
    images.push(image)
    return image
  })
  const revoke = vi.fn()
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL(file: File) {
        return `blob:${file.name}`
      }
      static revokeObjectURL = revoke
    },
  )
  const host = document.createElement("div")
  const root = createRoot(host)
  const view = within(host)
  onTestFinished(() => {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })
  const select = (name: string) =>
    act(() => {
      const file = new File(["photo"], name, { type: "image/webp" })
      root.render(
        <ToolImagePreview
          file={file}
          alt="Screenshot"
          showDetails
          className="h-64"
        />,
      )
    })
  select("first.webp")
  expect(view.getByRole("status")).toHaveTextContent("Loading image preview")
  const frame = host.firstElementChild
  select("next.webp")
  expect(revoke).toHaveBeenCalledWith("blob:first.webp")
  act(() => {
    fireEvent.load(images[1])
    fireEvent.error(images[0])
  })
  expect(view.getByAltText("Screenshot")).toHaveAttribute(
    "src",
    "blob:next.webp",
  )
  expect(host).not.toHaveTextContent("first.webp")
  select("broken.webp")
  expect(view.queryByAltText("Screenshot")).toBeNull()
  act(() => {
    fireEvent.error(images[2])
  })
  expect(view.getByRole("alert")).toHaveTextContent("Try another file")
  expect(host.firstElementChild).toBe(frame)
  expect(host.querySelector("[data-shimmer]")).toBeNull()
  act(() => root.render(null))
  expect(revoke.mock.calls.flat()).toEqual([
    "blob:first.webp",
    "blob:next.webp",
    "blob:broken.webp",
  ])
})

it("keeps the export layout and exposes a download only when ready", () => {
  const host = document.createElement("div")
  const output = {
    url: "blob:logo",
    width: 48,
    height: 48,
    size: 1024,
    filename: "logo-48x48.png",
  }
  for (const result of [null, output]) {
    host.innerHTML = renderToStaticMarkup(
      <ImageExportPanel output={result} originalSize={2048} iconSize={48} />,
    )
    expect(host.querySelectorAll(".tool-metrics > div")).toHaveLength(3)
    expect(host.querySelector<HTMLElement>(".aspect-video")?.style.height).toBe(
      "96px",
    )
    if (result) {
      expect(
        within(host).getByRole("link", { name: "Download image" }),
      ).toHaveAttribute("download", output.filename)
      expect(host.querySelector("[data-shimmer]")).toBeNull()
    } else expect(host.querySelector("a")).toBeNull()
  }
})

it("keeps the score and metric rows visible for every pending URL", () => {
  const host = document.createElement("div")
  host.innerHTML = renderToStaticMarkup(<ComparisonSkeleton pages={3} />)
  const columns = host.querySelectorAll(".tool-comparison-page")
  expect(columns).toHaveLength(3)
  for (const column of columns) {
    expect(column.querySelector(".tool-score-line [data-shimmer]")).toBeTruthy()
    expect(
      column.querySelectorAll(".tool-comparison-metrics dd [data-shimmer]"),
    ).toHaveLength(7)
  }
})

it("reserves the PageSpeed report through partial results and retry", async ({
  onTestFinished,
}) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    },
  )
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  onTestFinished(() => {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  })
  const url = "https://example.com/"
  const first = Promise.withResolvers<Response>()
  const fetcher = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce(
      Response.json({ error: "Unavailable" }, { status: 503 }),
    )
  vi.stubGlobal("fetch", fetcher)
  act(() => root.render(<CoreWebVitalsTool />))
  const view = within(host)
  const input = view.getByLabelText("Page URL")
  act(() => {
    fireEvent.change(input, { target: { value: url } })
  })
  await act(async () =>
    view.getByRole("button", { name: "Run PageSpeed" }).click(),
  )
  const reserved = resultCardSize.report.split(" ")
  expect(host.querySelector("[data-skeleton-region]")).toHaveClass(...reserved)
  await act(async () => {
    first.resolve(
      Response.json({
        delivery: {
          url,
          html: "<p>Example</p>",
          durationMs: 123,
          sizeBytes: 2048,
        },
      }),
    )
    await vi.dynamicImportSettled()
  })
  const retry = view.getByRole("button", { name: "Try again" })
  expect(retry.closest('[data-slot="card"]')).toHaveClass(...reserved)
  expect(view.getByText("123 ms")).toBeVisible()
  await act(async () => retry.click())
  expect(view.getByRole("alert").parentElement).toHaveClass(...reserved)
  expect(host.querySelector("[data-shimmer]")).toBeNull()
  expect(input).toHaveValue(url)
  expect(fetcher).toHaveBeenCalledTimes(2)
})

it("keeps the audit form in place and removes loading on error and retry", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const { promise, resolve } = Promise.withResolvers<Response>()
  const fetcher = vi
    .fn()
    .mockReturnValueOnce(promise)
    .mockResolvedValueOnce(
      Response.json({
        results: [
          {
            url: "https://example.com",
            audit: {
              finalUrl: "https://example.com",
              title: "Example",
              score: 100,
              findings: [],
              responseTimeMs: 42,
            },
          },
        ],
      }),
    )
  vi.stubGlobal("fetch", fetcher)
  try {
    act(() => root.render(<SeoAuditTool />))
    const view = within(host)
    const url = view.getByLabelText("Page URL")
    act(() => {
      fireEvent.change(url, { target: { value: "https://example.com" } })
    })
    const action = view.getByRole("button", { name: "Run audit" })
    await act(async () => action.click())
    expect(action).toBeDisabled()
    expect(action).toHaveAttribute("aria-busy", "true")
    expect(action).toHaveAttribute("data-shimmer")
    expect(view.getByRole("status")).toHaveTextContent("Scanning page")
    const reservedSize = ["min-h-96", "sm:min-h-64"]
    expect(host.querySelector("[data-skeleton-region]")).toHaveClass(
      ...reservedSize,
    )
    expect(url).toHaveValue("https://example.com")
    await act(async () =>
      resolve(Response.json({ error: "Try again" }, { status: 503 })),
    )
    expect(view.getByRole("alert")).toHaveTextContent("Try again")
    expect(view.getByRole("alert").parentElement).toHaveClass(...reservedSize)
    expect(host.querySelector("[data-shimmer]")).toBeNull()
    expect(action).toBeEnabled()
    await act(async () =>
      view.getByRole("button", { name: "Try again" }).click(),
    )
    expect(view.getByText("Example")).toBeVisible()
    expect(host.querySelector("[data-shimmer]")).toBeNull()
    expect(view.queryByRole("alert")).toBeNull()
    expect(fetcher).toHaveBeenCalledTimes(2)
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})
