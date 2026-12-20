import { expect, it, vi } from "vitest"
import { advance } from "@/lib/blog/store"
import { processBlog } from "@/lib/blog/worker"
import prisma from "@/lib/prisma"
import { runEditor } from "@/lib/blog/router"

vi.mock("@/lib/blog/router", () => ({ runEditor: vi.fn() }))
vi.mock("@/lib/blog/store", () => ({
  funded: () => ({}),
  advance: vi.fn(),
  eligible: vi.fn(),
  listing: {},
}))
vi.mock("@/lib/prisma", () => ({
  default: {
    product: { findFirst: vi.fn().mockResolvedValue({ id: "product" }) },
    blogPost: {
      findFirst: vi.fn().mockResolvedValue({
        id: "post",
        version: 1,
        stage: "research",
        byline: "Sample",
        topic: "Example",
        product: {
          description: "Description",
          tagline: "Tagline",
          keywords: [],
        },
      }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  },
}))

it.each(["valid", "same host", "repeated question", "router failure"])(
  "processes queued research with %s",
  async (scenario) => {
    const brief = {
      angle: "A launch",
      sources: ["first", scenario === "same host" ? "first" : "second"].map(
        (host) => ({
          title: host,
          url: `https://${host}.example/`,
          finding: "Sample",
        }),
      ),
      questions: [
        "How?",
        "Why?",
        scenario === "repeated question" ? "How?" : "When?",
      ],
    }
    if (scenario === "router failure")
      vi.mocked(runEditor).mockRejectedValueOnce(Error("Missing search count"))
    else vi.mocked(runEditor).mockResolvedValueOnce(brief)
    await processBlog()
    expect(prisma.blogPost.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          stage: { in: ["research", "drafting", "reviewing"] },
        }),
      }),
    )
    expect(runEditor).toHaveBeenLastCalledWith(
      "research",
      expect.objectContaining({ topic: "Example" }),
    )
    expect(advance).toHaveBeenLastCalledWith(
      expect.anything(),
      scenario === "valid"
        ? { stage: "interview", brief }
        : { stage: "interview", feedback: expect.stringContaining("retry") },
    )
  },
)
