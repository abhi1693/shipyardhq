import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it } from "vitest"

import { TrafficReportSkeleton } from "@/app/(public)/analytics/TrafficReportSkeleton"
import {
  EvidenceSkeleton,
  ListingExampleSkeleton,
  MakerExampleSkeleton,
} from "@/app/(public)/why-shipyard/ExampleSkeletons"
import { reportPresets } from "@/lib/analytics/publicReportRange"

it("reserves the period controls, plot and breakdowns without presenting sample statistics", () => {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(<TrafficReportSkeleton />)
  expect(within(node).getByRole("status")).toHaveTextContent(
    "Loading traffic report",
  )
  expect(
    node.querySelectorAll(".traffic-period-options [data-shimmer]"),
  ).toHaveLength(reportPresets.length)
  expect(node.querySelector(".traffic-summary [data-shimmer]")).toBeTruthy()
  expect(node.querySelector(".traffic-plot")).toHaveAttribute("data-shimmer")
  expect(node.querySelectorAll(".traffic-pair .traffic-panel")).toHaveLength(2)
  expect(node.querySelector("[inert]")).toHaveTextContent(/^$/)
})

it.each([
  [<EvidenceSkeleton />, ".why-evidence"],
  [<ListingExampleSkeleton />, ".why-example .why-art"],
  [<MakerExampleSkeleton />, ".why-maker-example"],
] as const)(
  "keeps live examples inert until their real links are available (%s)",
  (component, selector) => {
    const node = document.createElement("div")
    node.innerHTML = renderToStaticMarkup(component)
    expect(within(node).getByRole("status")).toHaveTextContent(/Loading/)
    expect(node.querySelector(selector)).toBeTruthy()
    expect(node.querySelector("[inert] [data-shimmer]")).toBeTruthy()
    expect(node.querySelector("a")).toBeNull()
  },
)
