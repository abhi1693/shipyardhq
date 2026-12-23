import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import PublicFooter from "@/components/layout/footers/public-footer"

it("keeps public destinations visible and labels the machine-readable file accurately", () => {
  const host = document.createElement("div")
  host.innerHTML = renderToStaticMarkup(<PublicFooter />)
  const links = Array.from(host.querySelectorAll("footer a"), (a) =>
    a.getAttribute("href"),
  )
  expect(new Set(links).size).toBe(links.length)
  expect(links).toEqual(
    expect.arrayContaining([
      "/",
      "/users",
      "/browse",
      "/leaderboard",
      "/member/products/add",
      "/legal/privacy-policy#cookies",
      "/legal/privacy-policy#contact",
    ]),
  )
  expect(host.querySelector('a[href="/llms.txt"]')?.textContent).toBe(
    "llms.txt",
  )
  expect(host.querySelector("details,button")).toBeNull()
  expect(host.querySelectorAll("footer nav[aria-label]")).toHaveLength(5)
})
