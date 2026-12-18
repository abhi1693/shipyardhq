import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent } from "@testing-library/dom"
import { it, expect, vi } from "vitest"
import { youtubeVideoId } from "@/lib/productWizard/youtube"
import { YouTubeThumbnail } from "@/components/molecules/YouTubeThumbnail"

it.each([
  "https://www.youtube.com/watch?t=30&v=aqz-KE-bpKQ",
  "youtu.be/aqz-KE-bpKQ?si=test",
  "https://m.youtube.com/shorts/aqz-KE-bpKQ",
  "https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ",
  "https://youtube.com/live/aqz-KE-bpKQ/",
])("recognizes %s", (url) => {
  expect(youtubeVideoId(url)).toBe("aqz-KE-bpKQ")
})
it.each([
  "",
  "https://youtube.com.example.org/watch?v=aqz-KE-bpKQ",
  "https://youtube.com/watch?v=short",
  "https://youtu.be/aqz-KE-bpKQ/more",
  "https://vimeo.com/123",
])("ignores %s", (url) => expect(youtubeVideoId(url)).toBeNull())
it("falls back on failed images and retries for a new video", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const node = document.createElement("div")
  const root = createRoot(node)
  const render = async (id: string) =>
    act(async () =>
      root.render(
        <YouTubeThumbnail
          url={`https://youtu.be/${id}?si=private`}
          fallback="Video"
        />,
      ),
    )
  try {
    await render("aqz-KE-bpKQ")
    const img = node.querySelector("img")!
    expect(img.src).toBe("https://i.ytimg.com/vi/aqz-KE-bpKQ/mqdefault.jpg")
    act(() => {
      fireEvent.error(img)
    })
    expect(node.textContent).toBe("Video")
    await render("abcdefghijk")
    expect(node.querySelector("img")?.src).toContain("/abcdefghijk/")
  } finally {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  }
})
