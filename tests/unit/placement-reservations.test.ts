import { expect, it, vi } from "vitest"
import {
  occupiedPositions,
  recordPositionChoices,
} from "@/lib/server/placementReservations"

const { findMany, createMany } = vi.hoisted(() => ({
  findMany: vi.fn(),
  createMany: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({
  default: { placementReservation: { findMany, createMany } },
}))
function record(product: string, slot: string) {
  return recordPositionChoices(product, "extra", [slot], new Map(), "attempt")
}
it.each([
  ["weekly:1", "weekly:4"],
  ["partner:4:1", "partner:4:2"],
  ["partner:4:1", "partner:76:2"],
])(
  "blocks an additional spot alongside an active %s on the same product",
  async (slot, other) => {
    findMany.mockResolvedValueOnce([{ slot }])
    expect(await record("product", other)).toBeNull()
  },
)
it("records choices independently and retries the same cart idempotently", async () => {
  findMany.mockResolvedValue([])
  const a = await record("a", "weekly:1")
  expect(await record("a", "weekly:1")).toBe(a)
  expect(await record("b", "weekly:1")).not.toBe(a)
  expect(await record("a", "weekly:2")).not.toBe(a)
  expect(createMany).toHaveBeenCalledWith({
    data: [{ bookingId: a, slot: "weekly:1", productId: "a", planId: "extra" }],
    skipDuplicates: true,
  })
})
it("checks only the current product's live paid spots", async () => {
  findMany.mockResolvedValueOnce([])
  expect(await occupiedPositions("a", ["weekly:1"])).toEqual({
    own: [],
    taken: [],
  })
  expect(findMany).toHaveBeenLastCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        productId: "a",
        grant: expect.objectContaining({ status: "active" }),
      }),
    }),
  )
})
