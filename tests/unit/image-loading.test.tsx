import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { fireEvent, within } from "@testing-library/dom"
import { it, expect, vi } from "vitest"

import { Image } from "@/components/atoms/image"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/atoms/avatar"
import { MarkdownEditor } from "@/components/molecules/MarkdownEditor"
import { ProductDescriptionCard } from "@/components/molecules/ProductDescriptionCard"
import { GuideCover } from "@/components/atoms/guide-cover"
import covers from "@/lib/guides/cover-files.json"

it("keeps a description image in the same frame in the editor and public listing", ({
  onTestFinished,
}) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  const root = createRoot(host)
  onTestFinished(() => {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })
  const content = '![Dashboard](/shot.webp "Preview")'
  const view = within(host)
  act(() => root.render(<MarkdownEditor value={content} onChange={vi.fn()} />))
  act(() => view.getByRole("button", { name: "Preview" }).click())
  for (const preview of [true, false]) {
    if (!preview)
      act(() => root.render(<ProductDescriptionCard description={content} />))
    const image = view.getByAltText("Dashboard")
    expect(image).toHaveAttribute("data-image-pending")
    expect(image).toHaveAttribute("src", "/shot.webp")
    expect(image).toHaveAttribute("title", "Preview")
    const frame = image.parentElement
    expect(frame).toHaveClass("aspect-video")
    act(() => {
      fireEvent.error(image)
    })
    expect(frame).toHaveTextContent("Dashboard")
    expect(host.querySelector("[data-image-pending]")).toBeNull()
  }
})

it("shows initials under the avatar shimmer and keeps them on failure", ({
  onTestFinished,
}) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  const root = createRoot(host)
  onTestFinished(() => {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })
  const image = document.createElement("img")
  Object.defineProperty(image, "complete", { value: false })
  vi.stubGlobal("Image", function () {
    return image
  })
  const status = vi.fn()
  act(() =>
    root.render(
      <Avatar>
        <AvatarImage
          src="/profile.webp"
          alt=""
          onLoadingStatusChange={status}
        />
        <AvatarFallback>RT</AvatarFallback>
      </Avatar>,
    ),
  )
  expect(status).toHaveBeenCalledWith("loading")
  expect(host.querySelector("[data-shimmer]")).not.toBeNull()
  expect(host).toHaveTextContent("RT")
  act(() => {
    fireEvent.error(image)
  })
  expect(status).toHaveBeenCalledWith("error")
  expect(host.querySelector("[data-shimmer]")).toBeNull()
  expect(host).toHaveTextContent("RT")
})

it("keeps art-directed sources, dimensions and priority on a loading guide cover", () => {
  const host = document.createElement("div")
  host.innerHTML = renderToStaticMarkup(
    <GuideCover src={covers[0]} sizes="50vw" eager />,
  )
  const img = host.querySelector("picture img")
  expect(host.querySelector("source")).toHaveAttribute("sizes", "50vw")
  expect(img).toHaveAttribute("data-image-pending")
  expect(img).toHaveAttribute("width", "1024")
  expect(img).toHaveAttribute("height", "506")
  expect(img).toHaveAttribute("fetchpriority", "high")
})

it("keeps preload and default lazy loading mutually exclusive", () => {
  const host = document.createElement("div")
  for (const preload of [true, false]) {
    host.innerHTML = renderToStaticMarkup(
      <Image
        src="/sailboat.avif"
        alt=""
        width={400}
        height={240}
        preload={preload}
      />,
    )
    const img = host.querySelector("img")
    expect(img).toHaveAttribute("data-image-pending")
    if (preload) expect(img).not.toHaveAttribute("loading", "lazy")
    else expect(img).toHaveAttribute("loading", "lazy")
  }
})

it("does not cover a supplied blur or an in-memory image with another placeholder", () => {
  for (const props of [
    { src: "/cover.webp", blurDataURL: "data:image/png;base64,iVBORw0KGgo=" },
    { src: "blob:https://example.com/photo" },
  ]) {
    const html = renderToStaticMarkup(
      <Image {...props} alt="" width={64} height={64} />,
    )
    expect(html).not.toContain("data-image-pending")
  }
})

it("clears a failed image without a fallback and keeps the caller's events", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const onError = vi.fn()
  const onLoad = vi.fn()
  const render = (src: string) => (
    <Image
      src={src}
      alt="Preview"
      width={60}
      height={30}
      onError={onError}
      onLoad={onLoad}
    />
  )
  try {
    act(() => root.render(render("/before.webp")))
    act(() => {
      fireEvent.error(host.querySelector("img")!)
    })
    expect(onError).toHaveBeenCalledOnce()
    expect(host.querySelector("img")).not.toHaveAttribute("data-image-pending")
    act(() => root.render(render("/after.webp")))
    expect(host.querySelector("img")).toHaveAttribute("data-image-pending")
    await act(async () => {
      fireEvent.load(host.querySelector("img")!)
    })
    expect(onLoad).toHaveBeenCalledOnce()
    expect(host.querySelector("img")).not.toHaveAttribute("data-image-pending")
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})

it("keeps a relative image URL intact and handles errors without a caller callback", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  try {
    const src = "/api/embed/products/sample?theme=light"
    act(() =>
      root.render(
        <Image src={src} alt="Badge" width={250} height={82} unoptimized />,
      ),
    )
    const img = host.querySelector("img")!
    expect(img).toHaveAttribute("src", src)
    act(() => {
      fireEvent.error(img)
    })
    expect(img).not.toHaveAttribute("data-image-pending")
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  }
})
