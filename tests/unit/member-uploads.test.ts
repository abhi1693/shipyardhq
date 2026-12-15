// @vitest-environment node
import sharp from "sharp"
import { beforeEach, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { POST as upload } from "@/app/api/uploads/route"
import { POST as gallery } from "@/app/api/products/[slug]/media/route"
import { IMAGE_SIZE_LIMIT } from "@/lib/productWizard/images"

const deps = vi.hoisted(() => ({
  auth: vi.fn(),
  active: vi.fn(),
  put: vi.fn(),
  remove: vi.fn(),
  product: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
}))
vi.mock("@clerk/nextjs/server", () => ({ auth: deps.auth }))
vi.mock("@/lib/server/userStatus", () => ({
  getActiveUserByClerkId: deps.active,
}))
vi.mock("@/lib/blob", () => ({ putBlob: deps.put, deleteBlob: deps.remove }))
vi.mock("@/lib/prisma", () => ({
  default: {
    product: { findUnique: deps.product },
    $transaction: (fn: (tx: unknown) => unknown) =>
      fn({
        product: { updateMany: deps.update },
        productMedia: { createManyAndReturn: deps.create },
      }),
  },
}))

function req(files: File[], folder = "media") {
  const body = new FormData()
  for (const file of files) body.append("file", file)
  body.set("folder", folder)
  body.set("productId", "demo")
  return new NextRequest("https://example.org/api/uploads", {
    method: "POST",
    body,
  })
}
const file = (text: string, type = "image/png") =>
  new File([text], "image.png", { type })
const svg = file(
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32"/></svg>',
  "image/svg+xml",
)
const context = { params: Promise.resolve({ slug: "mine" }) }
beforeEach(() => {
  vi.resetAllMocks()
  deps.auth.mockResolvedValue({ userId: "external" })
  deps.active.mockResolvedValue({ id: "owner" })
  deps.product.mockResolvedValue({
    id: "demo",
    updatedAt: new Date(1),
    _count: { ProductMedia: 5 },
  })
  deps.put.mockResolvedValue({ url: "https://image.test/p.webp" })
})

it("rejects invalid, oversized or ambiguous uploads before storing anything", async () => {
  for (const [request, status] of [
    [req([]), 400],
    [req([file("not an image")]), 415],
    [req([file("", "image/png")]), 415],
    [req([svg, svg]), 400],
    [req([svg], "../demo"), 400],
    [req([file("x".repeat(IMAGE_SIZE_LIMIT + 1))]), 413],
    [req([file(await svg.text(), "image/jpeg")]), 415],
  ] as const)
    expect((await upload(request)).status).toBe(status)
  expect(deps.put).not.toHaveBeenCalled()
})
it("rasterizes vector images and keeps file names private", async () => {
  expect((await upload(req([svg]))).status).toBe(200)
  const [key, buffer, options] = deps.put.mock.calls[0]
  expect(key).toMatch(/^external\/products\/demo\/media\/[a-f\d-]+\.webp$/)
  expect((await sharp(buffer).metadata()).format).toBe("webp")
  expect(options.contentType).toBe("image/webp")
})
it("accepts supported image formats from the actual bytes", async () => {
  for (const format of ["jpeg", "avif", "png", "gif", "webp"] as const) {
    const buffer = await sharp({
      create: { width: 4, height: 4, channels: 3, background: "blue" },
    })
      .toFormat(format)
      .toBuffer()
    const image = new File([new Uint8Array(buffer)], "picture", {
      type: "image/" + format,
    })
    expect((await upload(req([image]))).status, format).toBe(200)
  }
})
it("enforces ownership and the available space in a product gallery", async () => {
  deps.product.mockResolvedValueOnce(null)
  expect((await gallery(req([svg]), context)).status).toBe(404)
  expect(deps.product).toHaveBeenCalledWith(
    expect.objectContaining({ where: { slug: "mine", userId: "owner" } }),
  )
  expect((await gallery(req([svg, svg]), context)).status).toBe(400)
  expect(deps.put).not.toHaveBeenCalled()
  deps.update.mockResolvedValue({ count: 0 })
  expect((await gallery(req([svg]), context)).status).toBe(409)
  expect(deps.create).not.toHaveBeenCalled()
  expect(deps.remove).toHaveBeenCalledWith("https://image.test/p.webp")
})
