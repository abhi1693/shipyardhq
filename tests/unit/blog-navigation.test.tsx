import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { connection } from "next/server"
import BlogStudio from "@/app/(member)/member/blog/page"
import ReviewQueue from "@/app/(member)/member/admin/blog/page"

vi.mock("next/server", () => ({
  connection: vi.fn(() => new Promise<void>(() => {})),
}))
vi.mock("@/lib/prisma", () => ({ default: {} }))
vi.mock("@/lib/blog/access", () => ({ blogMember: vi.fn() }))
vi.mock("@/app/(member)/member/blog/actions", () => ({ editBlog: vi.fn() }))

it.each([
  [BlogStudio, "Loading blog studio"],
  [ReviewQueue, "Loading blog review"],
] as const)(
  "renders a local fallback while %s waits for the request",
  (Page, label) => {
    const html = renderToStaticMarkup(
      <Page searchParams={Promise.resolve({})} />,
    )
    expect(connection).toHaveBeenCalled()
    expect(html).toContain(label)
    expect(html).toContain('role="status"')
  },
)
