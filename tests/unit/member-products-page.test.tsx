import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import { MemberProductsPageContent } from "@/components/templates/member/products/page-content"

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }))
const mocks = vi.hoisted(() => ({ products: vi.fn() }))
vi.mock("@/actions/member/products/actions", () => ({
  getUserProducts: mocks.products,
}))
vi.mock("@/actions/product-drafts/actions", () => ({
  deleteProductDraftAction: vi.fn(),
}))

const listing = {
  id: "listed",
  name: "Calendar",
  category: { name: "Productivity" },
  slug: "calendar",
  updatedAt: new Date("2026-12-12"),
  plan: "Free",
  planId: "free",
  analytics: { websiteClicks: 12 },
  websiteUrl: "https://calendar.example.com",
  logo: "",
  status: "published",
}

async function renderPage(planId?: string) {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    await MemberProductsPageContent({ query: { planId } }),
  )
  return within(node)
}

it.each([0, 1])(
  "shows resumable drafts alongside %i listings",
  async (total) => {
    const saved = {
      id: "saved",
      title: "Planner",
      updatedAt: new Date("2026-12-12"),
      currentStep: "assets",
      done: 5,
      websiteUrl: "https://plan.example.com",
    }
    mocks.products.mockResolvedValue({
      rows: total ? [listing, saved] : [saved],
      total: total + 1,
      totals: {
        all: total + 1,
        draft: 1,
        published: total,
        scheduled: 0,
        archived: 0,
      },
    })
    const page = await renderPage()
    expect(page.getByRole("table", { name: "Your products" })).toBeTruthy()
    expect(page.queryByText("List your first product")).toBeNull()
    expect(
      page.getByRole("link", { name: "Drafts 1" }).getAttribute("href"),
    ).toBe("/member/products?status=draft")
    expect(
      page.getByRole("link", { name: /Resume/ }).getAttribute("href"),
    ).toBe("/member/products/add/saved/assets")
    expect(page.queryByRole("button", { name: /Delete draft/ })).toBeNull()
    if (total) expect(page.getByText("Calendar")).toBeTruthy()
  },
)

it("keeps the first listing prompt for an empty workspace", async () => {
  mocks.products.mockResolvedValue({
    rows: [],
    total: 0,
    totals: { all: 0, draft: 0, published: 0, scheduled: 0, archived: 0 },
  })
  expect((await renderPage()).getByText("List your first product")).toBeTruthy()
})

it("does not include unfinished drafts in promotion choices", async () => {
  mocks.products.mockResolvedValue({
    rows: [listing],
    total: 1,
    totals: { all: 1, draft: 0, published: 1, scheduled: 0, archived: 0 },
  })
  const page = await renderPage("plan")
  expect(page.getByText("Choose a product to promote")).toBeTruthy()
  expect(page.queryByRole("table")).toBeNull()
  expect(
    page.getByRole("link", { name: /Calendar/ }).getAttribute("href"),
  ).toBe("/member/products/calendar/upgrade?planId=plan")
})

it("exposes reviewable search and keeps the active filters when paging", async () => {
  mocks.products.mockResolvedValue({
    rows: [listing],
    total: 30,
    totals: { all: 30, draft: 0, published: 30, scheduled: 0, archived: 0 },
  })
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    await MemberProductsPageContent({
      query: { q: "calendar", status: "published", page: "2", sort: "az" },
    }),
  )
  const page = within(node)
  const search = page.getByRole("search")
  expect(
    page.getByRole("combobox", { name: "Sort listings" }),
  ).toHaveTextContent("Name A–Z")
  expect(search.getAttribute("toolname")).toBe("search_member_listings")
  expect(search.hasAttribute("toolautosubmit")).toBe(false)
  expect(page.getByText("Page 2 of 3")).toBeTruthy()
  expect(page.getByRole("link", { name: "Next" }).getAttribute("href")).toBe(
    "/member/products?q=calendar&sort=az&status=published&page=3",
  )
  expect(
    page.getByRole("link", { name: "Previous" }).getAttribute("href"),
  ).toBe("/member/products?q=calendar&sort=az&status=published")
})

it("keeps a clear reset action for searches without matches", async () => {
  mocks.products.mockResolvedValue({
    rows: [],
    total: 0,
    totals: { all: 0, draft: 0, published: 0, scheduled: 0, archived: 0 },
  })
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    await MemberProductsPageContent({
      query: { q: "unknown", planId: "special" },
    }),
  )
  const page = within(node)
  expect(page.queryByText("List your first product")).toBeNull()
  expect(page.getByText(/No listings match/)).toBeTruthy()
  expect(page.getByRole("link", { name: "Reset" }).getAttribute("href")).toBe(
    "/member/products?planId=special",
  )
})

it("uses one management table, even when a member has a single product", async () => {
  mocks.products.mockResolvedValue({
    rows: [listing],
    total: 1,
    totals: { all: 1, draft: 0, published: 1, scheduled: 0, archived: 0 },
  })
  const page = await renderPage()
  const table = within(page.getByRole("table", { name: "Your products" }))
  expect(table.getAllByRole("row")).toHaveLength(2)
  expect(
    table.getByRole("columnheader", { name: "Website clicks" }),
  ).toBeTruthy()
  expect(table.getByText("12")).toBeTruthy()
  expect(table.getByRole("link", { name: "Promote Calendar" })).toBeTruthy()
  expect(
    table
      .getByRole("link", { name: /Calendar calendar.example/ })
      .getAttribute("href"),
  ).toBe("/member/products/calendar")
  for (const action of ["Edit", "Analytics", "Delete"]) {
    expect(table.queryByRole("link", { name: action + " Calendar" })).toBeNull()
  }
  expect(page.queryByText("Edit listing sections")).toBeNull()
  expect(page.queryByRole("search")).toBeNull()
})

it("shows an upcoming relaunch in Scheduled while keeping the publication status and one All entry", async () => {
  mocks.products.mockResolvedValue({
    rows: [{ ...listing, launchDate: "2026-12-19" }],
    total: 1,
    totals: { all: 1, draft: 0, published: 1, scheduled: 1, archived: 0 },
  })
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    await MemberProductsPageContent({ query: { status: "scheduled" } }),
  )
  const page = within(node)
  expect(page.getByRole("link", { name: "Scheduled 1" })).toHaveAttribute(
    "aria-current",
    "page",
  )
  expect(page.getByRole("link", { name: "All 1" })).toHaveAttribute(
    "href",
    "/member/products",
  )
  expect(page.getByRole("link", { name: "Published 1" })).toHaveAttribute(
    "href",
    "/member/products?status=published",
  )
  expect(page.getByText("Relaunch · Dec 19, 2026")).toHaveAttribute(
    "datetime",
    "2026-12-19",
  )
  expect(page.getByText("published")).toBeTruthy()
  expect(page.getByRole("link", { name: "Promote Calendar" })).toBeTruthy()
  expect(page.queryByRole("search")).toBeNull()
})
