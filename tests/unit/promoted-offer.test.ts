import { beforeEach, expect, it, vi } from "vitest"
import { GET } from "@/app/api/advertising/placements/route"

const { delivery, catalog, stock } = vi.hoisted(() => ({
  delivery: vi.fn(),
  catalog: vi.fn(),
  stock: vi.fn(),
}))
vi.mock("@/lib/server/commerce/delivery", () => ({ getPlacements: delivery }))
vi.mock("@/lib/prisma", () => ({
  default: { commerceOffer: { findMany: catalog }, $queryRaw: stock },
}))

const offer = {
  sku: "promoted",
  priceCents: 1900,
  days: 7,
  units: 1,
  capacity: 1,
  enabled: true,
  version: 1,
}
function request(query = "sku=promoted&sample=1") {
  return GET(
    new Request("http://localhost/api/advertising/placements?" + query),
  )
}
beforeEach(() => {
  vi.resetAllMocks()
  delivery.mockResolvedValue([])
  catalog.mockResolvedValue([offer])
  stock.mockResolvedValue([{ days: 0 }])
})

it("keeps existing delivery responses and skips optional price queries", async () => {
  expect(await (await request("sku=promoted")).json()).toEqual([])
  expect(await (await request("sku=homepage&sample=1")).json()).toEqual([])
  expect(catalog).not.toHaveBeenCalled()
})
it("never queries or displays a sample alongside paid inventory", async () => {
  const items = [{ id: "paid" }]
  delivery.mockResolvedValue(items)
  expect(await (await request()).json()).toEqual({ items, offer: null })
  expect(catalog).not.toHaveBeenCalled()
})
it("returns an uncached sample only with verified stock", async () => {
  const response = await request()
  expect(response.headers.get("cache-control")).toContain("no-store")
  expect(await response.json()).toEqual({ items: [], offer })
  expect(stock).toHaveBeenCalledTimes(1)
})
it.each([{ enabled: false }, { capacity: 0 }])(
  "skips unsellable offers %o",
  async (changed) => {
    catalog.mockResolvedValue([{ ...offer, ...changed }])
    expect(await (await request()).json()).toEqual({ items: [], offer: null })
    expect(stock).not.toHaveBeenCalled()
  },
)
it("suppresses samples when sold out or the inventory check fails", async () => {
  stock
    .mockResolvedValueOnce([{ days: 10000 }])
    .mockRejectedValueOnce(new Error("offline"))
  for (let i = 0; i < 2; i++)
    expect(await (await request()).json()).toEqual({ items: [], offer: null })
})
