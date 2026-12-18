import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import type { ComponentType } from "react"

import BlogLoading from "@/app/(member)/member/blog/loading"
import ReviewLoading from "@/app/(member)/member/admin/blog/loading"
import ProfileLoading from "@/app/(member)/member/account/profile/loading"
import ProductsLoading from "@/app/(member)/member/products/loading"
import ProductLoading from "@/app/(member)/member/products/[slug]/loading"
import AnalyticsLoading from "@/app/(member)/member/products/[slug]/analytics/loading"
import EditLoading from "@/app/(member)/member/products/[slug]/edit/loading"
import UpgradeLoading from "@/app/(member)/member/products/[slug]/upgrade/loading"
import AddLoading from "@/app/(member)/member/products/add/loading"
import DraftLoading from "@/app/(member)/member/products/add/[draftId]/[step]/loading"
import { WorkspaceSkeleton } from "@/components/templates/member/MemberLoading"
import { LazyAnalyticsLineChart } from "@/components/molecules/LazyAnalyticsCharts"

vi.mock("next/dynamic", () => ({
  default: (_load: unknown, { loading }: { loading: ComponentType }) => loading,
}))

it.each([
  [WorkspaceSkeleton, ".member-workspace"],
  [BlogLoading, ".member-panel"],
  [ReviewLoading, ".member-listing"],
  [ProfileLoading, ".member-panel-heading"],
  [ProductsLoading, ".inventory tbody .inventory-actions"],
  [ProductLoading, ".profile-thumbnails"],
  [AnalyticsLoading, ".member-metrics"],
  [EditLoading, ".aspect-video"],
  [UpgradeLoading, ".upgrade-plans"],
  [AddLoading, ".member-listing"],
  [DraftLoading, ".listing-body"],
] as const)(
  "renders one accessible status and non-interactive placeholders for %s",
  (Loading, selector) => {
    const root = document.createElement("div")
    root.innerHTML = renderToStaticMarkup(<Loading />)
    expect(within(root).getByRole("status")).toHaveTextContent(/^Loading /)
    expect(
      root.querySelector("[inert][aria-busy=true]")?.querySelector(selector),
    ).not.toBeNull()
    expect(root.querySelector("a,button,input,select,textarea")).toBeNull()
    expect(root.querySelectorAll("[data-shimmer]").length).toBeGreaterThan(1)
  },
)

it("reserves independent plot heights and legend space while charts load", () => {
  const root = document.createElement("div")
  const props = {
    data: [{ visitors: 1 }],
    config: { visitors: { label: "Visitors" } },
    lines: [],
  }
  root.innerHTML = renderToStaticMarkup(
    <>
      <LazyAnalyticsLineChart {...props} height={220} showLegend={false} />
      <LazyAnalyticsLineChart {...props} height={280} />
    </>,
  )
  expect(
    Array.from(
      root.querySelectorAll<HTMLElement>("[data-shimmer]"),
      (e) => e.style.height,
    ),
  ).toEqual(["220px", "280px"])
  expect(within(root).getAllByText("Visitors")).toHaveLength(1)
})
