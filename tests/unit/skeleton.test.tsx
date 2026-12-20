import { getByRole } from "@testing-library/dom"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"

import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

it("serves a single accessible status with inert, decorative placeholders", () => {
  const root = document.createElement("div")
  root.innerHTML = renderToStaticMarkup(
    <SkeletonRegion label="Loading products" className="grid">
      <Skeleton shimmer={false} className="h-10">
        <SkeletonLine className="w-32" />
      </Skeleton>
      <Skeleton data-slot="product-logo" className="size-10" />
    </SkeletonRegion>,
  )

  expect(getByRole(root, "status")).toHaveTextContent("Loading products")
  const region = root.querySelector('[aria-busy="true"]')
  expect(region).toHaveAttribute("inert")
  expect(region).toHaveAttribute("aria-hidden", "true")
  expect(region).not.toContainElement(getByRole(root, "status"))
  expect(region?.querySelectorAll("[data-skeleton]")).toHaveLength(3)
  expect(region?.querySelectorAll("[data-shimmer]")).toHaveLength(2)
  expect(region?.querySelector('[data-slot="product-logo"]')).toHaveAttribute(
    "data-shimmer",
  )
})
