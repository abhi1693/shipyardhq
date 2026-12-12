import { expect, it, vi } from "vitest"
import { reservePositions } from "@/lib/server/placementReservations"

const { findMany, createMany } = vi.hoisted(() => ({
  findMany: vi.fn(),
  createMany: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    $transaction: (run: (tx: unknown) => unknown) =>
      run({
        $executeRaw: vi.fn(),
        placementReservation: { findMany, createMany, deleteMany: vi.fn() },
      }),
  },
}))

it.each([
  ["weekly:1", "weekly:4"],
  ["partner:4:1", "partner:4:2"],
])(
  "blocks a second spot alongside %s across checkouts",
  async (slot, other) => {
    findMany.mockResolvedValueOnce([
      {
        productId: "product",
        slot,
        grantId: "paid",
        grant: { status: "active", expiresAt: null },
      },
    ])
    expect(await reservePositions("product", "extra", [other])).toBeNull()
  },
)

it("allows another featured row and a previously expired weekly spot", async () => {
  findMany.mockResolvedValueOnce([
    {
      productId: "product",
      slot: "partner:4:1",
      grantId: "paid",
      grant: { status: "active", expiresAt: null },
    },
    {
      productId: "product",
      slot: "weekly:1",
      grantId: "expired",
      grant: { status: "active", expiresAt: new Date(0) },
    },
  ])
  expect(
    await reservePositions("product", "pro", ["partner:28:2", "weekly:3"]),
  ).toBeTruthy()
  expect(createMany).toHaveBeenCalledOnce()
})
