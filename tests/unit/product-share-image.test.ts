import { expect, it, vi } from "vitest"
import { generateMetadata } from "@/app/(product)/products/[slug]/page"
import { absoluteOgImageUrl, siteConfig } from "@/lib/siteConfig"

const { getPublicProductMetaBySlug } = vi.hoisted(() => ({
  getPublicProductMetaBySlug: vi.fn(),
}))
vi.mock("@/lib/prisma", () => ({ prisma: {} }))
vi.mock("@/actions/public/products/actions", () => ({
  getPublicProductMetaBySlug,
}))
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: vi.fn(),
}))

it.each([
  [
    "https://cdn.example/banner.jpg",
    "/logo.png",
    "https://cdn.example/banner.jpg",
  ],
  ["   ", "/logo.png", new URL("/logo.png", siteConfig.url).href],
  [null, null, absoluteOgImageUrl],
])(
  "selects the share image for banner %s and logo %s",
  async (bannerImage, logo, expected) => {
    getPublicProductMetaBySlug.mockResolvedValue({
      name: "Example",
      bannerImage,
      logo,
    })
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "example" }),
    })
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({ url: expected }),
    ])
    expect(metadata.twitter?.images).toEqual([expected])
  },
)
