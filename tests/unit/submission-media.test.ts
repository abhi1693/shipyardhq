// @vitest-environment node
import { createHash } from "node:crypto"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import sharp from "sharp"
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest"

import { blobExists, putBlob } from "@/lib/blob"
import {
  coverVariant,
  directoryMediaUrl,
  mediaKeyPattern,
} from "@/lib/directories/media"
import {
  MediaError,
  prepareDirectoryMedia,
  restoreDirectoryMedia,
  storeDirectoryMedia,
} from "@/lib/directories/upload"

vi.mock("@/lib/blob", () => ({ blobExists: vi.fn(), putBlob: vi.fn() }))
let dir: string
let file: string
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "shipyard-images-"))
  file = join(dir, "sample.png")
  await sharp({
    create: { width: 800, height: 400, channels: 3, background: "#1d4852" },
  })
    .withExif({ IFD0: { Artist: "Private metadata" } })
    .png()
    .toFile(file)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})
afterAll(async () => rm(dir, { recursive: true, force: true }))

it("fits a wide logo inside the square tile with transparent space and strips metadata", async () => {
  const [logo] = await prepareDirectoryMedia("logo", file)
  expect(logo.key).toMatch(mediaKeyPattern.logo)
  const image = sharp(logo.body)
  const meta = await image.metadata()
  expect(meta).toMatchObject({
    width: 128,
    height: 128,
    format: "webp",
    hasAlpha: true,
  })
  expect(meta.exif).toBeUndefined()
  const alpha = await image.extractChannel("alpha").raw().toBuffer()
  expect(alpha[64]).toBe(0)
  expect(alpha[64 * 128 + 64]).toBe(255)
  expect(alpha.filter((val) => val === 255)).toHaveLength(128 * 64)
  expect((await prepareDirectoryMedia("logo", file))[0].key).toBe(logo.key)
  expect(putBlob).not.toHaveBeenCalled()
  expect(blobExists).not.toHaveBeenCalled()
})

it("makes responsive WebP covers and recreates the exact set from a portable original", async () => {
  const images = await prepareDirectoryMedia("cover", file)
  const [{ key, body }] = images
  expect(key).toMatch(mediaKeyPattern.cover)
  expect(images.map((i) => i.key)).toEqual([
    key,
    coverVariant(key, 320),
    coverVariant(key, 640),
  ])
  for (const [i, width, height] of [
    [0, 1200, 630],
    [1, 320, 168],
    [2, 640, 336],
  ]) {
    const meta = await sharp(images[i].body).metadata()
    expect(meta).toMatchObject({ width, height, format: "webp" })
    expect(meta.exif).toBeUndefined()
  }
  expect(await restoreDirectoryMedia(key, body)).toEqual(images)
  await expect(restoreDirectoryMedia(key, images[1].body)).rejects.toThrow(
    /checksum/,
  )
  await expect(
    restoreDirectoryMedia(key.replace("covers", "logos"), body),
  ).rejects.toThrow(/dimensions/)
  await expect(restoreDirectoryMedia("../" + key, body)).rejects.toThrow(/key/)
})

it("rejects arbitrary files, SVG uploads and oversized images before any storage access", async () => {
  const invalid = join(dir, "invalid.png")
  for (const content of [
    "text",
    '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"></svg>',
    Buffer.alloc(10 * 1024 * 1024 + 1),
  ]) {
    await writeFile(invalid, content)
    await expect(
      prepareDirectoryMedia("cover", invalid),
    ).rejects.toBeInstanceOf(MediaError)
  }
  await expect(prepareDirectoryMedia("logo", dir)).rejects.toBeInstanceOf(
    MediaError,
  )
  expect(blobExists).not.toHaveBeenCalled()
  expect(putBlob).not.toHaveBeenCalled()
})

const object = async () => {
  const logo = (await prepareDirectoryMedia("logo", file))[0]
  expect(logo.key).toBe(
    "directories/logos/" +
      createHash("sha256").update(logo.body).digest("hex") +
      ".webp",
  )
  return logo
}
it("only stores images in an explicitly selected bucket with a public HTTPS host", async () => {
  const image = await object()
  vi.stubEnv("R2_BUCKET", "")
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.example.org")
  await expect(storeDirectoryMedia(image)).rejects.toThrow("R2_BUCKET")
  vi.stubEnv("R2_BUCKET", "dev")
  vi.stubEnv("R2_PUBLIC_BASE_URL", "http://media.example.org")
  await expect(storeDirectoryMedia(image)).rejects.toThrow("HTTPS")
  expect(blobExists).not.toHaveBeenCalled()
  expect(putBlob).not.toHaveBeenCalled()
})

it("verifies public bytes for both uploaded and reused images before changing database references", async () => {
  const image = await object()
  vi.stubEnv("R2_BUCKET", "dev")
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://media.example.org/")
  const href = "https://media.example.org/" + image.key
  expect(directoryMediaUrl(image.key)).toBe(href)
  const headers = { "content-type": "image/webp" }
  const fetchMock = vi
    .fn()
    .mockImplementation(
      async () => new Response(new Uint8Array(image.body), { headers }),
    )
  vi.stubGlobal("fetch", fetchMock)
  vi.mocked(blobExists).mockResolvedValueOnce(false).mockResolvedValue(true)
  expect(await storeDirectoryMedia(image)).toBe("uploaded")
  expect(putBlob).toHaveBeenCalledWith(image.key, image.body, {
    contentType: "image/webp",
  })
  expect(fetchMock).toHaveBeenCalledWith(
    href,
    expect.objectContaining({ redirect: "error" }),
  )
  expect(await storeDirectoryMedia(image)).toBe("reused")
  for (const response of [
    new Response("wrong", { headers }),
    new Response("error", { status: 404 }),
    new Response(new Uint8Array(image.body), {
      headers: { "content-type": "text/html" },
    }),
  ]) {
    fetchMock.mockResolvedValueOnce(response)
    await expect(storeDirectoryMedia(image)).rejects.toThrow(
      /verification failed/,
    )
  }
  expect(putBlob).toHaveBeenCalledTimes(1)
})
