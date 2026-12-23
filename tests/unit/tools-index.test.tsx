import { fireEvent, within } from "@testing-library/dom"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { sampleAd } from "@/components/molecules/ServiceArtwork"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import FreeToolsPage from "@/app/(public)/tools/page"
import { ToolsIndexPage } from "@/components/templates/public/tools"
import { FREE_SEO_TOOLS } from "@/lib/tools/catalog"

it("places a compact sponsored card after the audit tools without guide artwork", async () => {
  const page = document.createElement("div")
  const root = createRoot(page)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const delivery = vi.fn<typeof fetch>(async () =>
    Response.json({
      items: [
        {
          id: "paid",
          token: "ticket",
          endsAt: Date.now() + 60000,
          creative: sampleAd,
        },
      ],
      offer: null,
    }),
  )
  vi.stubGlobal("fetch", delivery)
  try {
    await act(async () => root.render(<ToolsIndexPage />))
    expect(delivery).toHaveBeenCalledTimes(1)
    expect(delivery.mock.calls[0]?.[0]).toContain("sample=1")
    expect(page.querySelectorAll("[data-placement]")).toHaveLength(1)
    expect(
      page.querySelector(
        '#tools-audit + ul > li:last-child a[rel~="sponsored"] .promo-listing',
      ),
    ).toHaveTextContent("Sponsored")
  } finally {
    await act(async () => root.unmount())
    vi.unstubAllGlobals()
  }
})

it("keeps schema in organic order and links each task back to navigation", () => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(<FreeToolsPage />)
  const links = Array.from(
    page.querySelectorAll<HTMLAnchorElement>(".tool-card"),
  )
  expect(new Set(links.map((link) => link.pathname)).size).toBe(
    FREE_SEO_TOOLS.length,
  )
  const list = Array.from(
    page.querySelectorAll('script[type="application/ld+json"]'),
    (node) => JSON.parse(node.textContent!),
  ).find((data) => data["@type"] === "ItemList")
  expect(list.numberOfItems).toBe(links.length)
  expect(list.itemListElement).toEqual(
    links.map((link, index) =>
      expect.objectContaining({
        position: index + 1,
        name: link.querySelector("h3")?.textContent,
        url: expect.stringContaining(link.pathname),
      }),
    ),
  )
  expect(page.querySelectorAll(".tools-task-nav a")).toHaveLength(7)
  expect(page.querySelectorAll('a[href="#tools-tasks"]')).toHaveLength(7)
  expect(
    page.querySelector('.tools-listing a[href="/directories"]'),
  ).not.toBeNull()
})

it("omits the task grids and audit action for an empty catalog", () => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(<ToolsIndexPage tools={[]} />)
  expect(page.querySelector(".tools-cards, .tools-intro a")).toBeNull()
})

it("links the hero to the checklist after the directory and pairs tools with reading", () => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(<ToolsIndexPage />)
  expect(page.querySelector(".tools-intro p")).toHaveTextContent(
    `${FREE_SEO_TOOLS.length} tools`,
  )
  expect(
    page.querySelector('.tools-intro a[href="#launch-checklist"]'),
  ).not.toBeNull()
  const section = page.querySelector(".tools-catalog + #launch-checklist")!
  expect(
    Array.from(section.querySelectorAll("ol a"), (link) =>
      link.getAttribute("href"),
    ),
  ).toEqual([
    "/tools/xml-sitemap-generator",
    "/tools/open-graph-social-preview-generator",
    "/tools/utm-builder",
  ])
  expect(section.querySelectorAll(".tools-reading-link")).toHaveLength(3)
  expect(section.nextElementSibling).toHaveClass("tools-listing")
})

it("does not link to unavailable steps in a partial catalog", () => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(
    <ToolsIndexPage
      tools={FREE_SEO_TOOLS.filter((tool) => tool.slug === "utm-builder")}
    />,
  )
  expect(page.querySelectorAll(".tools-checklist li")).toHaveLength(1)
  expect(page.querySelector(".tools-reading-link")).toHaveAttribute(
    "href",
    "/guides/launch-analytics-plan",
  )
  expect(
    page.querySelector('.tools-intro a[href="/tools/seo-audit"]'),
  ).toBeNull()
})

it("starts a free listing from the directory with a website and keeps both discovery links", () => {
  const page = document.createElement("div")
  page.innerHTML = renderToStaticMarkup(<ToolsIndexPage />)
  const panel = page.querySelector(".tools-listing")!
  const form = panel.querySelector("form")!
  expect(form).toHaveAttribute("action", "/member/products/add")
  expect(form).toHaveAttribute("method", "get")
  expect(form.querySelector('input[name="websiteUrl"]')).toBeRequired()
  expect(form.querySelector('button[type="submit"]')).toHaveTextContent(
    "List your product",
  )
  expect(panel.querySelector('a[href="/browse"]')).not.toBeNull()
  expect(panel.querySelector('a[href="/directories"]')).not.toBeNull()
})

it("filters the local directory and task counts without refetching the sponsor", async () => {
  const page = document.createElement("div")
  document.body.append(page)
  const root = createRoot(page)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ items: [], offer: null })),
  )
  try {
    await act(async () => root.render(<ToolsIndexPage />))
    const directory = page.querySelector<HTMLElement>(".tools-catalog")!
    directory.scrollIntoView = vi.fn()
    const view = within(directory)
    const input = view.getByRole("searchbox")
    const tasks = view.getByRole("button", { name: "Tasks" })
    const type = (value: string) =>
      act(() => {
        fireEvent.change(input, { target: { value } })
      })
    act(() => {
      fireEvent.click(tasks)
    })
    expect(tasks).toHaveAttribute("aria-expanded", "true")
    act(() => {
      fireEvent.keyDown(directory.querySelector("nav a")!, { key: "Escape" })
    })
    expect(tasks).toHaveFocus()
    type("  SiteMap XML  ")
    expect(directory.scrollIntoView).toHaveBeenCalledTimes(1)
    expect(view.getByRole("status")).toHaveTextContent("3 tools found")
    expect(directory.querySelectorAll(".tool-card")).toHaveLength(3)
    expect(directory.querySelectorAll(".tools-task-nav a")).toHaveLength(1)
    expect(directory.querySelector(".tools-count")).toHaveTextContent("3")
    expect(
      directory.querySelector("#tools-audit")?.parentElement,
    ).toHaveAttribute("hidden")
    type("no such tool anywhere")
    expect(tasks).toBeDisabled()
    act(() => {
      fireEvent.click(view.getByRole("button", { name: "Show all tools" }))
    })
    expect(input).toHaveFocus()
    expect(input).toHaveValue("")
    expect(directory.querySelectorAll(".tool-card")).toHaveLength(
      FREE_SEO_TOOLS.length,
    )
    expect(fetch).toHaveBeenCalledTimes(1)
  } finally {
    await act(async () => root.unmount())
    page.remove()
    vi.unstubAllGlobals()
  }
})
