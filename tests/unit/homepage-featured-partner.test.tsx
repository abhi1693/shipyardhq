import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { HomepageSidebar } from "@/components/templates/public/homepage/HomepageSidebar"

import { LaunchEdition } from "@/components/templates/public/homepage/LaunchEdition"
import { FEATURED_PARTNER_POSITIONS } from "@/lib/constants"
import { assignFeaturedPartners } from "@/lib/server/homepage/featured-partners"
vi.mock("@/lib/prisma", () => ({ default: {} }))

const sidebar = {
  previous: null,
  current: true,
  leaders: [],
  leaderboardHref: "/leaderboard/weekly/2026/50",
}

const products = Array.from({ length: 80 }, (_, n) => ({
  id: String(n),
  slug: `product-${n}`,
  sponsoredWebsiteUrl: `https://product-${n}.example/launch`,
  name: `Product ${n}`,
  categories: [],
  tagline: "Test product",
  logo: "",
  createdAt: "2026-12-08",
}))

function renderGrid(count: number) {
  const root = document.createElement("div")
  const slots = FEATURED_PARTNER_POSITIONS.map(
    ({ after, slug, priceCents }, i) => ({
      after,
      slug,
      days: 7,
      price: `$${priceCents / 100}`,
      products: i === 0 ? [products[33]] : [],
    }),
  )
  root.innerHTML = renderToStaticMarkup(
    <LaunchEdition
      items={products.slice(0, count)}
      week="2026-12-07"
      currentWeek="2026-12-07"
      partnerSlots={slots}
    />,
  )
  return root
}

describe("homepage featured partner rows", () => {
  it.each([0, 3, 4, 27, 28, 51, 52, 75, 76, 80])(
    "inserts pairs at reached product counts with %i launches",
    (count) => {
      const root = renderGrid(count)
      let launches = 0
      const positions: number[] = []
      for (const row of root.querySelectorAll(".edition-rows > li")) {
        if (row.classList.contains("edition-row")) {
          launches++
          continue
        }
        positions.push(launches)
        expect(row.getAttribute("data-featured-after")).toBe(String(launches))
        const position = FEATURED_PARTNER_POSITIONS.find(
          (p) => p.after === launches,
        )!
        const links = [...row.querySelectorAll("a")]
        expect(links).toHaveLength(2)
        expect(links[1]).toHaveAttribute("href", `/pricing#${position.slug}`)
        expect(links[1]).toHaveTextContent(
          `$${position.priceCents / 100}for 7 days`,
        )
        if (launches === 4) {
          expect(links[0]).toHaveAttribute(
            "href",
            "https://product-33.example/launch",
          )
          expect(links[0]).toHaveAttribute(
            "rel",
            expect.stringContaining("sponsored"),
          )
        }
      }
      expect(positions).toEqual(
        FEATURED_PARTNER_POSITIONS.map((p) => p.after).filter(
          (n) => n <= count,
        ),
      )
      expect(launches).toBe(count)
    },
  )

  it("keeps standalone bookings in their purchased row and fills remaining cards with distinct entitled partners", () => {
    const product = (id: string, slug: string) => ({ id, plan: { slug } })
    const lower = [
      product("a", "featured-partner-row-4"),
      product("b", "featured-partner-row-4"),
      product("c", "featured-partner-row-4"),
    ]
    const included = [
      product("d", "pro"),
      product("e", "pro"),
      product("f", "pro"),
    ]
    const [top, second, third, bottom] = assignFeaturedPartners(
      [...lower, ...included],
      "hour",
    )
    expect(top).toHaveLength(2)
    expect(second).toHaveLength(1)
    expect(third).toHaveLength(0)
    expect(new Set([...top, ...second])).toEqual(new Set(included))
    expect(bottom).toHaveLength(2)
    expect(bottom.every((p) => lower.includes(p))).toBe(true)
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
      "Scores update after each day ends at midnight UTC.",
    )
  })
})

it("honors a reserved right card without shifting it into a free left card", () => {
  const selected = { id: "p", plan: { slug: "pro" }, position: "partner:28:2" }
  const rows = assignFeaturedPartners([selected], "week")
  expect(rows[1][0]).toBeUndefined()
  expect(rows[1][1]).toBe(selected)
  expect(rows.flat()).toEqual([selected])
})
it("alternates paid right-side sponsors without moving the left sponsor", () => {
  const partner = (id: string, side: number) => ({
    id,
    plan: null,
    position: "partner:28:" + side,
  })
  const pool = [partner("b", 2), partner("a", 2), partner("c", 1)]
  expect(
    assignFeaturedPartners(pool, "2026-12-13T00")[1].map((p) => p.id),
  ).toEqual(["c", "a"])
  expect(
    assignFeaturedPartners(pool, "2026-12-13T01")[1].map((p) => p.id),
  ).toEqual(["c", "b"])
})
