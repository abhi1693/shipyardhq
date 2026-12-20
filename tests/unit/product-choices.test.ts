// @vitest-environment node
import { expect, it, vi } from "vitest"
import { GET } from "@/app/api/products/choices/route"
const mocks = vi.hoisted(() => ({
  auth: vi.fn(async () => ({ userId: "member" as string | null })),
  categories: vi.fn(),
  alternatives: vi.fn(),
}))
vi.mock("server-only", () => ({}))
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }))
vi.mock("@/lib/prisma", () => ({
  default: {
    category: { findMany: mocks.categories },
    alternativeProduct: { findMany: mocks.alternatives },
  },
}))
vi.mock("@/lib/cache", () => ({}))
function choices(search: string) {
  return GET(new Request("https://example.test/api/products/choices?" + search))
}
it("requires login and limits selected-ID lookups", async () => {
  mocks.auth.mockResolvedValueOnce({ userId: null })
  expect((await choices("kind=alternativeIds")).status).toBe(401)
  expect(
    (await choices("kind=alternativeIds&id=a&id=b&id=c&id=d")).status,
  ).toBe(400)
  expect(mocks.alternatives).not.toHaveBeenCalled()
})
it("only returns a page, searches websites and resumes from the last visible row", async () => {
  mocks.alternatives
    .mockResolvedValueOnce(
      Array.from({ length: 26 }, (_, i) => ({
        id: String(i),
        name: "Product " + i,
      })),
    )
    .mockResolvedValueOnce([])
  const page = await (await choices("kind=alternativeIds&q=demo")).json()
  expect(page.items).toHaveLength(25)
  expect(page.next).toBe("24")
  expect(
    mocks.alternatives.mock.calls[0][0].where.OR[1].websiteUrl.contains,
  ).toBe("demo")
  await choices("kind=alternativeIds&q=demo&cursor=24")
  expect(mocks.alternatives).toHaveBeenLastCalledWith(
    expect.objectContaining({ cursor: { id: "24" }, take: 26, skip: 1 }),
  )
})
it("resolves selected categories outside the current page", async () => {
  mocks.categories.mockResolvedValueOnce([{ id: "z", name: "Zoology" }])
  const response = await choices("kind=categoryIds&id=z")
  expect(mocks.categories).toHaveBeenCalledWith(
    expect.objectContaining({ where: { id: { in: ["z"] } }, take: 1 }),
  )
  expect(await response.json()).toEqual({
    items: [{ id: "z", name: "Zoology" }],
    next: null,
  })
})
