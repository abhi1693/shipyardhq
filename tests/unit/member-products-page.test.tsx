import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import { MemberProductsPageContent } from "@/components/templates/member/products/page-content"

const mocks = vi.hoisted(() => ({ products: vi.fn(), drafts: vi.fn() }))
vi.mock("@/actions/member/products/actions", () => ({
  getUserProducts: mocks.products,
}))
vi.mock("@/actions/product-drafts/actions", () => ({
  getMemberDrafts: mocks.drafts,
  deleteProductDraftAction: vi.fn(),
}))

const listing = {
  id: "listed",
  name: "Calendar",
  slug: "calendar",
  logo: "",
  status: "published",
}

async function renderPage(planId?: string) {
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    await MemberProductsPageContent({ planId }),
  )
  return within(node)
}

it.each([0, 1])(
  "shows resumable drafts alongside %i listings",
  async (total) => {
    mocks.products.mockResolvedValue({
      products: total ? [listing] : [],
      total,
    })
    mocks.drafts.mockResolvedValue([
      { id: "saved", title: "Planner", updated: "Jan 1", step: "assets" },
    ])
    const page = await renderPage()
    expect(mocks.drafts).toHaveBeenCalledWith("all")
    expect(page.queryByText("List your first product")).toBeNull()
    expect(page.getByText(/· 1 draft$/)).toBeTruthy()
    expect(
      page.getByRole("link", { name: /Resume/ }).getAttribute("href"),
    ).toBe("/member/products/add/saved/assets")
    expect(
      page.getByRole("button", { name: "Delete draft for Planner" }),
    ).toBeTruthy()
    if (total) expect(page.getByText("Calendar")).toBeTruthy()
  },
)

it("keeps the first listing prompt for an empty workspace", async () => {
  mocks.products.mockResolvedValue({ products: [], total: 0 })
  mocks.drafts.mockResolvedValue([])
  expect((await renderPage()).getByText("List your first product")).toBeTruthy()
})

it("does not include unfinished drafts in promotion choices", async () => {
  mocks.products.mockResolvedValue({ products: [listing], total: 1 })
  const page = await renderPage("plan")
  expect(page.getByText("Choose a product to promote")).toBeTruthy()
  expect(mocks.drafts).not.toHaveBeenCalled()
})
