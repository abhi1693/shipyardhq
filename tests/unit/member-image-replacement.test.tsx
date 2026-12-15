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
