import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { WebVitalsReport } from "@/components/organisms/tools/WebVitalsReport"
import type { PageSpeedReport } from "@/lib/tools/page-speed-report"

const report: PageSpeedReport = {
  strategy: "mobile",
  loadingExperience: {
    metrics: {
      LARGEST_CONTENTFUL_PAINT_MS: { percentile: 2000 },
      CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 2 },
      INTERACTION_TO_NEXT_PAINT: { percentile: 640 },
    },
  },
  lighthouseResult: {
    finalUrl: "https://example.com",
    categories: { performance: { title: "Performance", score: 0.92 } },
    audits: {
      "unused-javascript": {
        title: "Remove unused JavaScript",
        details: { overallSavingsMs: 320, resources: ["example.com/main.js"] },
      },
    },
  },
  findings: [
    {
      id: "button-name",
      title: "Unnamed button",
      category: "accessibility",
      elements: ["button#checkout"],
    },
  ],
}
function render(data: PageSpeedReport, comparison?: PageSpeedReport) {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(
    <WebVitalsReport
      comparison={comparison}
      report={data}
      onCompare={vi.fn()}
    />,
  )
  return container
}
it("keeps the failure, excess and next step together above lab scores and exports", () => {
  const page = render(report)
  const first = page.querySelector(".vitals-field li")
  expect(first).toHaveTextContent("640 ms")
  expect(first).toHaveTextContent("440 ms above 200 ms")
  expect(first).toHaveTextContent("Record a slow click")
  expect(page.textContent?.match(/440 ms/g)).toHaveLength(1)
  expect(page.querySelector("footer")).toHaveTextContent("Export CSV")
  expect(page.textContent).toMatch(
    /Responsiveness.*Page fixes.*Lighthouse results.*Export CSV/,
  )
})
it("shows resource paths and selectors inline even without field data", () => {
  const page = render({ ...report, loadingExperience: undefined })
  expect(page.querySelector("h3")).toHaveTextContent(
    "Mobile Lighthouse results",
  )
  expect(page).toHaveTextContent("Lab scores only")
  expect(page.querySelector(".vitals-reference")).toBeNull()
  expect(page.textContent).toMatch(
    /Performance92.*Page fixes.*Lab measurements/,
  )
  expect(page.querySelector(".vitals-field")).toBeNull()
  for (const evidence of ["example.com/main.js", "button#checkout"]) {
    const code = Array.from(page.querySelectorAll("code")).find(
      (el) => el.textContent === evidence,
    )
    expect(code).toBeDefined()
    expect(code?.closest("details")).toBeNull()
  }
})

it("shows measured delay separately from savings and skips the redundant root URL", () => {
  const page = render({
    ...report,
    strategy: "desktop",
    loadingExperience: {},
    lighthouseResult: {
      ...report.lighthouseResult,
      finalUrl: "https://example.com/",
      audits: {
        "server-response-time": {
          numericValue: 1475,
          details: { overallSavingsMs: 1375, resources: ["example.com/"] },
        },
      },
    },
  })
  expect(page.querySelector("h3")).toHaveTextContent(
    "Desktop Lighthouse results",
  )
  const first = page.querySelector(".vitals-actions li")
  expect(first).toHaveTextContent("Initial server response took 1.48 s")
  expect(first).toHaveTextContent("Potential savings 1.38 s")
  expect(first?.querySelector("code")).toBeNull()
})
it("compares actual lab measurements without empty field rows when both devices lack field data", () => {
  const device = (
    strategy: PageSpeedReport["strategy"],
    numericValue: number,
  ): PageSpeedReport => ({
    ...report,
    strategy,
    loadingExperience: {},
    lighthouseResult: {
      ...report.lighthouseResult,
      audits: { "largest-contentful-paint": { numericValue } },
    },
  })
  const page = render(device("desktop", 800), device("mobile", 2300))
  const table = page.querySelector("table")
  expect(table).toHaveTextContent(
    /MobileDesktop.*Largest contentful paint2.3 s800 ms/,
  )
  expect(table).not.toHaveTextContent("Insufficient data")
  expect(page.querySelector(".vitals-measurements")).toBeNull()
})
it("keeps a partial measurement and its action when the overall verdict is unavailable", () => {
  const page = render({
    ...report,
    loadingExperience: {
      metrics: { INTERACTION_TO_NEXT_PAINT: { percentile: 640 } },
    },
  })
  expect(page).toHaveTextContent("Lab scores only")
  expect(page.querySelector(".vitals-field li")).toHaveTextContent(
    "440 ms above",
  )
  expect(page.querySelector(".vitals-field li")).toHaveTextContent(
    "Record a slow click",
  )
})
