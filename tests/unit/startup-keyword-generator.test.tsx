import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"

import { StartupKeywordGeneratorTool } from "@/components/organisms/tools/StartupKeywordGeneratorTool"
import { buildKeywordClusters } from "@/lib/tools/startup-keywords"

const required = {
  productName: "",
  offering: "product launch platform",
  audience: "startup founders",
  outcome: "",
  competitor: "",
}

it("makes useful category ideas from required fields without claiming optional clusters", () => {
  const clusters = buildKeywordClusters(required)
  const ideas = clusters.flatMap((cluster) => cluster.keywords)
  expect(clusters.map((cluster) => cluster.name)).toEqual([
    "Core category",
    "Commercial investigation",
    "Questions and education",
  ])
  expect(ideas).toContain("product launch platform for startup founders")
  expect(ideas).not.toContain("product launch platform platform")
  expect(ideas).not.toContain("top product launch platform tools")
  expect(new Set(ideas).size).toBe(ideas.length)
  expect(buildKeywordClusters({ ...required, offering: " " })).toEqual([])
})

it("adds branded, outcome and named comparison ideas only when supplied", () => {
  const clusters = buildKeywordClusters({
    ...required,
    productName: "Shipyard",
    outcome: "launch a product",
    competitor: "Product Hunt",
  })
  const ideas = clusters.flatMap((cluster) => cluster.keywords)
  expect(ideas).toContain("how can startup founders launch a product")
  expect(ideas).toContain("shipyard vs product hunt")
  expect(ideas).toContain("shipyard pricing")
})

it("announces live results and links to the result heading", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const view = within(host)
  try {
    act(() => root.render(<StartupKeywordGeneratorTool />))
    expect(view.getByRole("status")).toBeEmptyDOMElement()
    expect(view.queryByRole("link", { name: "View keyword ideas" })).toBeNull()
    act(() =>
      fireEvent.change(view.getByLabelText(/Product category/), {
        target: { value: required.offering },
      }),
    )
    act(() =>
      fireEvent.change(view.getByLabelText(/Target audience/), {
        target: { value: required.audience },
      }),
    )
    expect(view.getByRole("status")).toHaveTextContent(
      "keyword ideas ready in 3 clusters",
    )
    expect(
      view.getByRole("link", { name: "View keyword ideas" }),
    ).toHaveAttribute("href", "#keyword-results-heading")
    expect(host.querySelector("#keyword-results-heading")).not.toBeNull()
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})
