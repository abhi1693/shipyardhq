import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import { SiteVisits } from "@/components/templates/public/homepage/LaunchHero"

it("shows the visit total on the homepage and links to the analytics report", () => {
  const element = document.createElement("div")
  element.innerHTML = renderToStaticMarkup(
    <SiteVisits
      days={[
        { date: new Date("2026-12-01T00:00:00Z"), sessions: 120 },
        { date: new Date("2026-12-02T00:00:00Z"), sessions: 250 },
      ]}
    />,
  )
  const link = element.querySelector("a")
  expect(link).toHaveAttribute("href", "/analytics")
  expect(link).toHaveTextContent("370 site visits in 2 days")
})

it("omits the homepage counter when traffic data is unavailable", () => {
  expect(renderToStaticMarkup(<SiteVisits days={[]} />)).toBe("")
})
