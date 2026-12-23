import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import {
  HomepageReading,
  ProductTasks,
  MakerStories,
} from "@/components/templates/public/homepage/HomepageReading"
const { stories, categories } = vi.hoisted(() => ({
  stories: vi.fn(),
  categories: vi.fn(),
}))
vi.mock("@/lib/blog/public", () => ({ listArticles: stories }))
vi.mock("@/lib/server/homepage/collections", () => ({
  getTaskCategories: categories,
}))

it("offers three illustrated guides and open answers without inventory", () => {
  const html = renderToStaticMarkup(<HomepageReading hasProducts={false} />)
  expect(html.match(/<img /g)).toHaveLength(3)
  expect(html.match(/<dd>/g)).toHaveLength(4)
  expect(html).toContain("List your product for free")
  expect(html).not.toMatch(/<details|Sponsored|Find tools by task/)
  expect(stories).not.toHaveBeenCalled()
  expect(categories).not.toHaveBeenCalled()
})
it("only links to populated categories", async () => {
  categories.mockResolvedValueOnce([])
  expect(await ProductTasks()).toBeNull()
  categories.mockResolvedValueOnce([
    { slug: "developer-tools", name: "Developer tools" },
  ])
  const html = renderToStaticMarkup(await ProductTasks())
  expect(html).toContain("developer-tools")
  expect(html).not.toContain("customer-support")
})
it("shows the sponsor disclosure only with published stories", async () => {
  stories.mockResolvedValueOnce([])
  expect(await MakerStories()).toBeNull()
  stories.mockResolvedValueOnce([
    { id: "story", title: "A launch", byline: "Maker", summary: "The story" },
  ])
  const html = renderToStaticMarkup(await MakerStories())
  expect(html).toContain("Sponsored · Maker")
  expect(html).toContain("/blog/story")
  expect(stories).toHaveBeenCalledWith(2)
})
