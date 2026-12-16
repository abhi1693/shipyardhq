import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it } from "vitest"

import { PeriodicLeaderboardSkeleton } from "@/components/templates/public/leaderboard/periodic/skeleton"
import { RankingsLayout } from "@/components/templates/public/leaderboard/Rankings"

it.each([
  ["week", "Weekly leaderboard.", "Weekly"],
  ["day", "Daily recap.", "Daily"],
  ["month", "Monthly recap.", "Monthly"],
] as const)(
  "preserves the %s heading, current period and filters while the archive loads",
  (period, title, label) => {
    const node = document.createElement("div")
    node.innerHTML = renderToStaticMarkup(
      <PeriodicLeaderboardSkeleton period={period} />,
    )
    const view = within(node)
    expect(view.getByRole("status")).toHaveTextContent("Loading rankings")
    expect(view.getByRole("heading", { level: 1 })).toHaveTextContent(title)
    expect(
      node.querySelector(".ranking-tabs [aria-current]"),
    ).toHaveTextContent(label)
    expect(node.querySelector(".ranking-tabs a")).toBeNull()
    expect(node.querySelector(".ranking-filters [data-shimmer]")).toBeTruthy()
    expect(node.querySelector(".ranking-sidebar [data-shimmer]")).toBeTruthy()
    expect(
      node.querySelector("[inert] .ranking-row .ranking-logo[data-shimmer]"),
    ).toBeTruthy()

    node.innerHTML = renderToStaticMarkup(
      <RankingsLayout
        period={period}
        date={new Date("2026-12-15T00:00:00Z")}
        filters={null}
        sidebar={null}
      >
        Results
      </RankingsLayout>,
    )
    expect(view.getByRole("heading", { level: 1 })).toHaveTextContent(title)
    expect(view.getByRole("link", { name: label })).toHaveAttribute(
      "aria-current",
      "page",
    )
    expect(node.querySelector("[data-shimmer]")).toBeNull()
  },
)
