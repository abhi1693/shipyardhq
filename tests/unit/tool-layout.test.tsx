import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import ToolLayout from "@/app/(public)/tools/[slug]/layout"
import { FREE_SEO_TOOLS } from "@/lib/tools/catalog"

it.each(FREE_SEO_TOOLS)("uses the shared layout for $slug", async (tool) => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(
    await ToolLayout({
      params: Promise.resolve({ slug: tool.slug }),
      children: <div data-workspace />,
    }),
  )
  expect(page.querySelectorAll("h1")).toHaveLength(1)
  expect(page.querySelector(".tool-intro h1")).toHaveTextContent(tool.name)
  expect(page.querySelector(".tool-intro p")).toHaveTextContent(
    tool.description,
  )
  expect(page.querySelector(".tool-trail a")).toHaveAttribute("href", "/tools")
  expect(page.querySelectorAll("#tool [data-workspace]")).toHaveLength(1)
  expect(page.querySelectorAll(".tool-main .tool-notes article")).toHaveLength(
    tool.guide.length,
  )
  expect(page.querySelectorAll(".tool-main .tool-faq details")).toHaveLength(
    tool.faqs.length,
  )
  expect(page.querySelectorAll(".audit-scoring")).toHaveLength(
    ["seo-audit", "bulk-seo-audit", "seo-comparison"].includes(tool.slug)
      ? 1
      : 0,
  )
  const output = page.querySelector(".tool-output-info")!
  expect(output.querySelector("h2")).toHaveTextContent(tool.resultLabel)
  expect(
    Array.from(output.querySelectorAll("li"), (li) => li.textContent),
  ).toEqual(tool.features.filter((f) => f !== tool.resultLabel))
  expect(page.querySelector(".tool-sidebar .tool-related a")).not.toBeNull()
  expect(page.querySelectorAll(".tools-listing")).toHaveLength(1)
  expect(
    page.querySelector(".tool-detail-layout + .tool-listing form"),
  ).not.toBeNull()
  expect(page.querySelector(".tool-launch")).toBeNull()
})
