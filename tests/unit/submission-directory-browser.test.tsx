import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it } from "vitest"
import { DirectoryBrowser } from "@/components/templates/public/directories/DirectoryBrowser"
import { Destination } from "@/components/templates/public/directories/DirectoryParts"
import type { Summary } from "@/lib/directories/catalog"

const shipyard: Summary = {
  slug: "shipyard-hq",
  name: "Shipyard HQ",
  domain: "shipyardhq.dev",
  category: "launches",
  productTypes: ["saas"],
  logo: null,
  headline: "How to submit to Shipyard HQ",
  summary: "Publish a product page.",
  pricing: "freemium",
  linkType: "dofollow",
  linkEvidence: "free_plan",
  reciprocal: "optional",
  method: "account",
  submissionUrl: "https://shipyardhq.dev/member/products/add",
  instructionsOnly: false,
  publishedAt: new Date("2026-12-17"),
  rating: 37,
  stale: false,
  measuredOn: new Date("2026-12-17"),
}

it("uses Shipyard controls and keeps rating attribution out of the headers", () => {
  const external: Summary = {
    ...shipyard,
    slug: "example",
    name: "Example",
    domain: "example.org",
    submissionUrl: "https://example.org/instructions",
    instructionsOnly: true,
    linkType: "unknown",
    linkEvidence: "unknown",
    rating: null,
    measuredOn: null,
  }
  const node = document.createElement("div")
  node.innerHTML = renderToStaticMarkup(
    <DirectoryBrowser
      items={[shipyard, external]}
      defaultSort="free"
      intro={null}
      rail={null}
    >
      <Destination item={shipyard} full />
    </DirectoryBrowser>,
  )
  const view = within(node)
  const table = view.getByRole("table")
  expect(node.querySelector("#browse-results")?.firstElementChild).toBe(
    table.parentElement,
  )
  expect(node.querySelector(".sd-heading")).toBeNull()
  expect(table).toHaveAttribute("data-slot", "table")
  expect(
    Array.from(table.querySelectorAll("th"), (h) => h.textContent),
  ).toEqual(["Directory", "Cost", "Link type", "DR", "Submission"])
  expect(
    view.getByRole("heading", { name: "Domain Rating" }),
  ).toHaveTextContent(/^Domain Rating$/)
  expect(
    view.getByRole("button", { name: "1 directory at DR 30–39" }),
  ).toBeEnabled()
  expect(
    view.getByRole("button", { name: "0 directories at DR 90+" }),
  ).toBeDisabled()
  expect(node.querySelector(".sd-attribution a")).toHaveAttribute(
    "href",
    "https://ahrefs.com/",
  )
  expect(view.getByRole("searchbox")).toHaveAttribute("data-slot", "input")
  expect(view.getByRole("checkbox")).toHaveAttribute("data-slot", "checkbox")
  expect(node.querySelectorAll('[data-slot="select-trigger"]')).toHaveLength(6)
  const actions = view.getAllByRole("link", { name: "Submit to Shipyard HQ" })
  expect(actions).toHaveLength(2)
  for (const action of actions) {
    expect(action).toHaveAttribute("data-slot", "button")
    expect(action).toHaveAttribute("href", "/member/products/add")
    expect(action).not.toHaveAttribute("target")
    expect(action.querySelector("svg")).toBeNull()
  }
  const help = view.getByRole("link", { name: /View instructions for Example/ })
  expect(help).toHaveTextContent("Instructions")
  expect(help).toHaveAttribute("href", external.submissionUrl)
  expect(help).toHaveAttribute("target", "_blank")
  expect(help.querySelector("svg")).toBeNull()
})
