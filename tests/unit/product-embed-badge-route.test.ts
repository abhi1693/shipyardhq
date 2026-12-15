import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const prismaMocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
}))

vi.mock("@/lib/prisma", () => ({
  default: {
    product: {
      findUnique: prismaMocks.findUnique,
    },
  },
}))

import { GET } from "@/app/api/embed/products/[slug]/route"
import { BRAND_NAME } from "@/lib/brand"

async function callBadgeRoute(url: string, slug = "openclaw-mission-control") {
  return GET(new NextRequest(url), {
    params: Promise.resolve({ slug }),
  })
}

describe("product embed badge route", () => {
  beforeEach(() => {
    prismaMocks.findUnique.mockReset()
    prismaMocks.findUnique.mockResolvedValue({
      id: "public-listing",
    })
  })

  it("returns SVG badges even when PNG format is requested", async () => {
    const response = await callBadgeRoute(
      "https://shipyardhq.dev/api/embed/products/openclaw-mission-control?format=png&theme=light",
    )
    const svg = await response.text()

    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("image/svg+xml")
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
    )
    expect(svg).toContain("<svg")
    expect(svg).toContain("FEATURED ON")
    expect(svg).toContain(BRAND_NAME)
  })

  it("scales the badge without changing its intrinsic dimensions or relying on external assets", async () => {
    const response = await callBadgeRoute(
      "https://shipyardhq.dev/api/embed/products/openclaw-mission-control?format=svg&theme=dark",
    )
    const svg = await response.text()

    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("image/svg+xml")
    expect(svg).toContain("FEATURED ON")
    expect(svg).toContain(BRAND_NAME)
    const badge = new DOMParser().parseFromString(
      svg,
      "image/svg+xml",
    ).documentElement
    expect(badge.localName).toBe("svg")
    expect(badge.getAttribute("width")).toBe("502")
    expect(badge.getAttribute("height")).toBe("164")
    expect(badge.getAttribute("viewBox")).toBe("0 0 502 164")
    expect(badge.getAttribute("aria-label")).toBe(`Featured on ${BRAND_NAME}`)
    expect(badge.querySelector("image, script, foreignObject")).toBeNull()
    expect(svg).not.toContain("data:font")
  })

  it("keeps existing theme and type URLs working with a light default", async () => {
    const url =
      "https://shipyardhq.dev/api/embed/products/openclaw-mission-control"
    const read = async (query: string) =>
      (await callBadgeRoute(url + query)).text()
    const light = await read("?theme=light")
    const dark = await read("?theme=dark")
    expect(dark).not.toBe(light)
    expect(await read("")).toBe(light)
    expect(await read("?theme=other&type=other")).toBe(light)
    expect(await read("?type=featured&theme=DARK&format=svg")).toBe(dark)
  })

  it("returns 404 when the product is not public", async () => {
    prismaMocks.findUnique.mockResolvedValueOnce(null)

    const response = await callBadgeRoute(
      "https://shipyardhq.dev/api/embed/products/missing-product?format=png",
      "missing-product",
    )

    expect(prismaMocks.findUnique).toHaveBeenCalledWith({
      where: { slug: "missing-product", status: "published" },
      select: { id: true },
    })
    expect(response.status).toBe(404)
    expect(await response.text()).toBe("Badge not found")
  })
})
