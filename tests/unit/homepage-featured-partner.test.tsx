import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { HomepageSidebar } from "@/components/templates/public/homepage/HomepageSidebar"

const offer = { price: "$24.99", days: 7, includedInPro: true }
const sidebar = {
  previous: null,
  current: true,
  offer,
  partners: [],
  leaders: [],
  leaderboardHref: "/leaderboard/weekly/2026/50",
}

describe("homepage featured partner slot", () => {
  it("shows two separately priced vacancies when both spots are open", () => {
    const root = document.createElement("div")
    root.innerHTML = renderToStaticMarkup(<HomepageSidebar {...sidebar} />)
    const slot = root.querySelector("#homepage-featured-partner")
    const vacancies = slot!.querySelectorAll("a")
    expect(vacancies).toHaveLength(2)
    for (const vacancy of vacancies) {
      expect(vacancy.querySelector("h2")).toHaveTextContent("Featured partner")
      expect(vacancy).toHaveTextContent("Included with Pro")
      expect(vacancy).toHaveTextContent("$24.99 for 7 days")
      expect(vacancy).toHaveAttribute("href", "/pricing#featured-partner")
    }
  })

  const acme = {
    slug: "acme",
    name: "Acme",
    logo: null,
    tagline: "A project planner",
  }

  it("shows one sponsored link and offers the remaining spot", () => {
    const root = document.createElement("div")
    root.innerHTML = renderToStaticMarkup(
      <HomepageSidebar {...sidebar} partners={[acme]} />,
    )
    const slot = root.querySelector("#homepage-featured-partner")
    expect(slot).toHaveTextContent("A project planner")
    const links = slot!.querySelectorAll("a")
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute("href", "/r/sponsored/acme")
    expect(links[0]).toHaveAttribute(
      "rel",
      expect.stringContaining("sponsored"),
    )
    expect(links[1]).toHaveTextContent("$24.99 for 7 days")
  })

  it("shows exactly two partners when inventory is full", () => {
    const partners = [
      acme,
      { ...acme, slug: "atlas", name: "Atlas" },
      { ...acme, slug: "other" },
    ]
    const root = document.createElement("div")
    root.innerHTML = renderToStaticMarkup(
      <HomepageSidebar {...sidebar} partners={partners} />,
    )
    const slot = root.querySelector("#homepage-featured-partner")!
    expect(
      [...slot.querySelectorAll("a")].map((link) => link.getAttribute("href")),
    ).toEqual(["/r/sponsored/acme", "/r/sponsored/atlas"])
    expect(slot).not.toHaveTextContent("Sponsor this spot")
  })
})

describe("homepage weekly leaders", () => {
  it("links each product in leaderboard order and shows its rank without its score", () => {
    const leaders = ["Slate", "Atlas", "Hatch"].map((name, index) => ({
      name,
      slug: name.toLowerCase(),
      logo: null,
      category: index === 0 ? { name: "Design" } : null,
      leaderboardRank: index + 1,
      scoreCount: 998 - index,
    }))
    const root = document.createElement("div")
    root.innerHTML = renderToStaticMarkup(
      <HomepageSidebar {...sidebar} leaders={leaders} />,
    )
    const section = root.querySelector("#homepage-top-three")!
    expect(section.querySelector("h2 a")).toHaveAttribute(
      "href",
      sidebar.leaderboardHref,
    )
    const rows = [...section.querySelectorAll("ol li a")]
    expect(rows[0].querySelector("small")).toHaveTextContent("Design")
    expect(rows[1].querySelector("small")).toBeNull()
    expect(
      rows.map((link) => link.querySelector("strong")?.textContent),
    ).toEqual(leaders.map((product) => product.name))
    rows.forEach((link, index) => {
      expect(link).toHaveAttribute("href", `/products/${leaders[index].slug}`)
      expect(link.querySelector(".edition-sidebar-rank")).toHaveTextContent(
        String(index + 1),
      )
      expect(link).not.toHaveTextContent(String(leaders[index].scoreCount))
    })
  })

  it("shows an empty state before any products are ranked", () => {
    const root = document.createElement("div")
    root.innerHTML = renderToStaticMarkup(<HomepageSidebar {...sidebar} />)
    const section = root.querySelector("#homepage-top-three")!
    expect(section.querySelector("ol")).toBeNull()
    expect(section).toHaveTextContent(
      "This week’s rankings are still taking shape.",
    )
  })
})
