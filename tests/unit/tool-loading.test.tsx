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
  SeoComparisonTool,
  BulkSeoAuditTool,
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
    expect(
      host.querySelector(".tool-launch, .tools-listing, .tool-faq"),
    ).toBeNull()
    if (
      slug === "bulk-seo-audit" ||
      slug === "seo-audit" ||
      slug === "seo-comparison"
    ) {
      expect(host.querySelector(".audit-form [data-shimmer]")).not.toBeNull()
    }
    if (slug === "seo-audit") {
      expect(host.querySelector(".audit-example")).toHaveTextContent(
        "Example finding",
      )
    }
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
  const columns = host.querySelectorAll(".comparison-loading > div")
  expect(columns).toHaveLength(3)
  for (const column of columns)
    expect(column.querySelectorAll("[data-shimmer]")).toHaveLength(6)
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
    expect(
      host.querySelector(".audit-report .audit-filters [data-shimmer]"),
    ).not.toBeNull()
    expect(host.querySelector(".audit-pending-finding")).not.toBeNull()
    expect(host.querySelector(".tool-metrics")).toBeNull()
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

it("validates before scanning and retires the report when the URL changes", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const fetcher = vi.fn().mockResolvedValue(
    Response.json({
      results: [
        {
          url: "https://example.com/",
          audit: {
            requestedUrl: "https://example.com/",
            finalUrl: "https://example.com/",
            status: 200,
            title: "Example",
            score: 49,
            scannedAt: "2026-01-02T12:00:00Z",
            responseTimeMs: 40,
            findings: [
              {
                id: "indexing",
                label: "Indexing directive",
                tone: "error",
                evidence: "noindex",
                recommendation: "Check the tag.",
              },
            ],
          },
        },
      ],
    }),
  )
  vi.stubGlobal("fetch", fetcher)
  try {
    act(() => root.render(<SeoAuditTool />))
    const view = within(host)
    const field = view.getByLabelText("Page URL")
    expect(field).toHaveAttribute("autocomplete", "off")
    const form = host.querySelector("form")!
    act(() => {
      fireEvent.change(field, { target: { value: "bad url" } })
      fireEvent.submit(form)
    })
    expect(fetcher).not.toHaveBeenCalled()
    expect(field).toHaveAttribute("aria-invalid", "true")
    expect(view.getByRole("alert")).toHaveTextContent("public page URL")
    await act(async () => {
      fireEvent.change(field, { target: { value: "example.com" } })
      fireEvent.submit(form)
    })
    expect(host.querySelector(".audit-issues article")).toHaveTextContent(
      "noindex",
    )
    expect(host.querySelector('[aria-live="polite"]')).toHaveTextContent(
      "exclude",
    )
    expect(view.getByText("Export Markdown")).toBeVisible()
    act(() => {
      fireEvent.change(field, { target: { value: "example.com/about" } })
    })
    expect(view.queryByText("Export Markdown")).toBeNull()
    expect(fetcher).toHaveBeenCalledTimes(1)
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})

it("keeps drafts local across filters and compares only repeat scans of the same page", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const { analyzeSeoHtml } = await import("@/lib/tools/seo-audit")
  let description = "Original"
  const fetcher = vi.fn(async (_path: string, init: RequestInit) => {
    const url = JSON.parse(String(init.body)).urls[0]
    return Response.json({
      results: [
        {
          url,
          audit: analyzeSeoHtml({
            requestedUrl: url,
            finalUrl: url,
            status: 200,
            sizeBytes: 1200,
            responseTimeMs: 34,
            html: `<title>Example page</title><meta name="description" content="${description}">`,
          }),
        },
      ],
    })
  })
  vi.stubGlobal("fetch", fetcher)
  try {
    act(() => root.render(<SeoAuditTool />))
    const view = within(host)
    const run = async (value: string) => {
      await act(async () => {
        fireEvent.change(view.getByLabelText("Page URL"), { target: { value } })
        fireEvent.submit(host.querySelector("form")!)
      })
    }
    await run("https://example.com")
    const draft = view.getByLabelText("Draft description")
    expect(draft).toHaveValue("Original")
    expect(host.querySelector(".audit-issues details")).toBeNull()
    const issues = host.querySelectorAll(".audit-issues article")
    expect(issues.length).toBeGreaterThan(1)
    for (const row of issues)
      expect(row.querySelector(".audit-finding-body")).toBeVisible()
    expect(view.queryByText("Edit description")).toBeNull()
    act(() => {
      fireEvent.change(draft, { target: { value: "My local edit" } })
    })
    act(() => view.getByRole("button", { name: /Passed/ }).click())
    expect(view.getByText("Successful HTTP response")).toBeVisible()
    act(() => view.getByRole("button", { name: /Issues/ }).click())
    expect(draft).toHaveValue("My local edit")
    expect(fetcher).toHaveBeenCalledTimes(1)
    description = "Useful page description. ".repeat(6)
    await run("https://example.com")
    expect(view.getByText(/Previous score/)).toBeVisible()
    expect(host.querySelector(".audit-changes")).toHaveTextContent(
      "Warning → Passed",
    )
    await run("https://example.org")
    expect(view.queryByText(/Previous score/)).toBeNull()
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})

it("normalizes batch input, sorts results and retries only failed pages", async () => {
  const { analyzeSeoHtml } = await import("@/lib/tools/seo-audit")
  const rootUrl = "https://example.com/"
  const second = rootUrl + "b"
  const third = rootUrl + "c"
  const result = (url: string, score: number) => ({
    url,
    audit: {
      ...analyzeSeoHtml({
        requestedUrl: url,
        finalUrl: url,
        status: 200,
        sizeBytes: 100,
        responseTimeMs: 20,
        html: "<html></html>",
      }),
      score,
    },
  })
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        results: [
          result(rootUrl, 70),
          result(second, 60),
          { url: third, error: "Timeout" },
        ],
      }),
    )
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(Response.json({ results: [result(third, 80)] }))
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("fetch", fetcher)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  try {
    act(() => root.render(<BulkSeoAuditTool />))
    const view = within(host)
    const field = view.getByRole("textbox")
    const input = (value: string) =>
      act(() => {
        fireEvent.change(field, { target: { value } })
      })
    input(Array.from({ length: 11 }, (_, i) => rootUrl + i).join("\n"))
    expect(view.getByText("Run bulk audit")).toBeDisabled()
    expect(host).toHaveTextContent("Remove 1 URL")
    input(
      ["example.com", rootUrl + "#test", "bad url", second, third].join("\r\n"),
    )
    expect(host).toHaveTextContent("Duplicates skipped on line 2")
    expect(host).toHaveTextContent("Check line 3")
    const click = async (name: string) =>
      act(async () => {
        fireEvent.click(view.getByRole("button", { name }))
      })
    await click("Audit 3 valid pages")
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({
      bulk: true,
      urls: [rootUrl, second, third],
    })
    expect(host.querySelector(".bulk-issues details")).toBeNull()
    expect(view.getAllByText("Page title is missing")).toHaveLength(1)
    const repeated = view.getByText("Page title is missing").closest("article")
    expect(repeated).toHaveTextContent("All 2 scanned pages")
    expect(repeated?.querySelector("ul")).toBeNull()
    expect(host.querySelector("tbody th")).toHaveTextContent(second)
    await click("Page")
    expect(host.querySelector("tbody th")).toHaveTextContent(rootUrl)
    await click("Retry " + third)
    expect(view.getByRole("alert")).toHaveTextContent("scanner")
    expect(host.querySelectorAll("tbody tr")).toHaveLength(2)
    await click("Retry " + third)
    expect(JSON.parse(fetcher.mock.calls[2][1].body).urls).toEqual([third])
    expect(host.querySelectorAll("tbody tr")).toHaveLength(3)
    expect(host).toHaveTextContent("3 of 3 scanned")
    act(() => {
      fireEvent.click(host.querySelector("tbody button")!)
    })
    expect(host.querySelector(".audit-issues article")).toBeVisible()
    await click("Back to all pages")
    input("new.example.com")
    expect(view.queryByRole("table")).toBeNull()
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})

it("compares only distinct successful URLs, preserving pages through retry and view changes", async () => {
  const { analyzeSeoHtml } = await import("@/lib/tools/seo-audit")
  const urls = Array.from({ length: 6 }, (_, i) => "https://example.com/" + i)
  function success(url: string) {
    return {
      url,
      audit: analyzeSeoHtml({
        requestedUrl: url,
        finalUrl: url,
        status: 200,
        sizeBytes: 2000,
        responseTimeMs: 50,
        html: `<title>Product ${url}</title><h1>Example</h1>`,
      }),
    }
  }
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        results: [success(urls[0]), { url: urls[1], error: "Timeout" }],
      }),
    )
    .mockResolvedValueOnce(Response.json({ results: [success(urls[1])] }))
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("fetch", fetcher)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  try {
    act(() => root.render(<SeoComparisonTool />))
    const view = within(host)
    const set = (value: string) =>
      act(() => {
        fireEvent.change(view.getByRole("textbox"), { target: { value } })
      })
    const click = async (name: string) =>
      act(async () => {
        fireEvent.click(view.getByRole("button", { name }))
      })
    set("example.com\nhttps://example.com/#first")
    expect(view.getByText("Compare pages")).toBeDisabled()
    set(urls.join("\n"))
    expect(view.getByText("Compare pages")).toBeDisabled()
    expect(host).toHaveTextContent("Remove 1 URL")
    set(urls.slice(0, 2).join("\n") + "\ninvalid input")
    await click("Compare 2 valid pages")
    expect(view.queryByRole("table")).toBeNull()
    expect(host).toHaveTextContent("Two successful scans")
    await click("Retry " + urls[1])
    expect(JSON.parse(fetcher.mock.calls[1][1].body).urls).toEqual([urls[1]])
    expect(view.getByRole("table")).toBeVisible()
    act(() => {
      fireEvent.change(view.getByRole("combobox"), {
        target: { value: urls[1] },
      })
    })
    expect(host.querySelector("thead th:nth-child(2)")).toHaveTextContent(
      "example.com/1",
    )
    act(() => {
      fireEvent.click(view.getByRole("checkbox"))
    })
    expect(host.querySelector("[data-metric=status]")).toBeNull()
    expect(host.querySelector("[data-metric=title]")).toBeVisible()
    expect(fetcher).toHaveBeenCalledTimes(2)
    set("example.org")
    expect(view.queryByRole("table")).toBeNull()
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})
