import StepMedia from "@/app/(member)/member/products/shared/step2"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { FormProvider, useForm } from "react-hook-form"
import { fireEvent, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import ImageUploadField from "@/components/molecules/ImageUploadField"
import { uploadListingImage } from "@/lib/productWizard/images"

vi.mock("@/lib/productWizard/images", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/productWizard/images")>()),
  uploadListingImage: vi.fn(),
}))

const previous = "/old.webp"
function Media() {
  const form = useForm({ defaultValues: { logo: previous } })
  return (
    <FormProvider {...form}>
      <ImageUploadField name="logo" productId="example" />
    </FormProvider>
  )
}

it("leaves the existing image in place until replacement succeeds and allows a failed upload to be retried", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const view = within(host)
  const file = new File(["data"], "new.webp", { type: "image/webp" })
  const upload = vi.mocked(uploadListingImage)
  try {
    await act(async () => root.render(<Media />))
    const open = () => view.getByRole("link", { name: "Open Product logo" })
    const picker = host.querySelector('input[type="file"]')!
    const replace = view.getByRole("button", { name: "Replace Product logo" })
    const launch = vi.spyOn(picker as HTMLInputElement, "click")
    fireEvent.click(replace)
    expect(launch).toHaveBeenCalledOnce()

    await act(async () => {
      fireEvent.error(view.getByAltText("Product logo"))
    })
    expect(
      view.getByRole("img", { name: "Product logo preview unavailable" }),
    ).toBeTruthy()
    expect(open()).toHaveAttribute("href", previous)
    await act(async () => {
      fireEvent.drop(replace, { dataTransfer: { files: [file, file] } })
    })
    expect(view.getByRole("alert")).toHaveTextContent(/one image/)
    expect(upload).not.toHaveBeenCalled()
    expect(open()).toHaveAttribute("href", previous)

    upload
      .mockRejectedValueOnce(new Error("Upload failed."))
      .mockResolvedValueOnce("/new.webp")
    await act(async () => {
      fireEvent.change(picker, { target: { files: [file] } })
    })
    expect(open()).toHaveAttribute("href", previous)
    expect(view.getByRole("alert")).toHaveTextContent("Upload failed.")
    await act(async () => {
      fireEvent.click(view.getByRole("button", { name: "Retry" }))
    })
    expect(upload).toHaveBeenLastCalledWith(file, "example", "logos")
    expect(open()).toHaveAttribute("href", "/new.webp")
    expect(view.getByAltText("Product logo")).toBeTruthy()
    expect(view.queryByRole("alert")).toBeNull()
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
})

it("reserves a slot for each incoming screenshot and clears failed uploads", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  const view = within(host)
  const { promise, resolve } = Promise.withResolvers<string>()
  const second = Promise.withResolvers<string>()
  vi.mocked(uploadListingImage)
    .mockReturnValueOnce(promise)
    .mockReturnValueOnce(second.promise)
  function Assets() {
    const form = useForm({
      defaultValues: {
        logo: "",
        bannerImage: "",
        videoUrl: "",
        galleryMedia: [previous],
      },
    })
    return (
      <FormProvider {...form}>
        <StepMedia productId="example" />
      </FormProvider>
    )
  }
  try {
    await act(async () => root.render(<Assets />))
    const files = ["first.webp", "second.webp"].map(
      (name) => new File(["data"], name, { type: "image/webp" }),
    )
    const add = view.getByRole("button", { name: "Upload screenshots" })
    await act(async () => {
      fireEvent.drop(add, { dataTransfer: { files } })
    })
    expect(add).toBeDisabled()
    expect(view.getByAltText("Screenshot 1")).toBeVisible()
    expect(
      host.querySelectorAll("[aria-busy=true] [data-shimmer]"),
    ).toHaveLength(2)
    await act(async () => resolve("/new.webp"))
    expect(view.getByRole("status")).toHaveTextContent("Uploading 1 of 2")
    await act(async () => second.reject(new Error("Unavailable")))
    expect(view.getByRole("alert")).toHaveTextContent(
      "One image couldn’t be uploaded",
    )
    expect(view.getByAltText("Screenshot 2")).toBeVisible()
    expect(host.querySelector("[data-shimmer]")).toBeNull()
    expect(
      view.getByRole("button", { name: "Upload screenshots" }),
    ).toBeEnabled()
  } finally {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  }
})
