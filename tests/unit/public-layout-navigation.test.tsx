import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"

vi.mock("@/components/layout/headers/public-header", () => ({
  default: () => null,
}))
vi.mock("@/components/layout/footers/public-footer", () => ({
  default: () => null,
}))
vi.mock("@/lib/metadata", () => ({ buildSectionMetadata: () => ({}) }))

import PublicLayout from "@/app/(public)/layout"

it("renders public navigation and page content without a placement dependency", () => {
  const html = renderToStaticMarkup(
    <PublicLayout>
      <p>Page content</p>
    </PublicLayout>,
  )
  expect(html).toContain("Page content")
  expect(html).not.toContain("data-placement")
})
