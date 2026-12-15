"use client"

import { Button } from "@/components/atoms/button"
import { useState } from "react"
import { ExternalLink, ImagePlus, Loader2, Upload, X } from "lucide-react"
import { useFormContext, useWatch } from "react-hook-form"
import { Image } from "@/components/atoms/image"
import { imageError, uploadListingImage } from "@/lib/productWizard/images"
import { MediaDropzone } from "./MediaDropzone"

export default function ImageUploadField({
  name,
  productId,
}: {
  name: "logo" | "bannerImage"
  productId: string
}) {
  const { setValue, control } = useFormContext()
  const value = useWatch({ control, name })
  const logo = name === "logo"
  const label = logo ? "Product logo" : "Social banner"
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [retry, setRetry] = useState<File | null>(null)
  async function upload(file: File) {
    if (busy) return
    setRetry(null)
    const problem = imageError(file)
    if (problem) return setError(problem)
    setError("")
    setBusy(true)
    try {
      const url = await uploadListingImage(
        file,
        productId,
        logo ? "logos" : "banners",
      )
      setValue(name, url, { shouldDirty: true, shouldValidate: true })
    } catch (reason) {
      setRetry(file)
      setError(
        reason instanceof Error && reason.constructor === Error
          ? reason.message
          : "Upload failed. Please try again.",
      )
    } finally {
      setBusy(false)
    }
  }

  function remove() {
    setError("")
    setRetry(null)
    setValue(name, "", { shouldDirty: true, shouldValidate: true })
  }
  const shape = logo
    ? "size-24 shrink-0"
    : "w-full " + (value ? "aspect-[1200/628] max-h-64" : "min-h-28")
  const picker = value ? (
    <div
      className={`relative overflow-hidden rounded-md border border-[#dbe5df] bg-white ${shape}`}
    >
      <Image
        src={value}
        alt={label}
        fill
        className="object-contain"
        sizes="(min-width: 1280px) 32vw, 90vw"
      />
      <div className="absolute top-1 right-1 flex gap-1">
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${label}`}
          className="grid size-7 place-items-center rounded bg-white/95 shadow-sm hover:bg-[#edf5f0]"
        >
          <ExternalLink size={14} />
        </a>
        <Button
          variant="ghost"
          size="auto"
          type="button"
          className="grid size-7 place-items-center rounded bg-white/95 shadow-sm hover:bg-red-50 hover:text-red-700"
          aria-label={`Remove ${label}`}
          disabled={busy}
          onClick={remove}
        >
          <X size={16} />
        </Button>
      </div>
    </div>
  ) : (
    <MediaDropzone
      className={shape}
      label={`Upload ${label}`}
      disabled={busy}
      onFiles={(files) =>
        files.length === 1
          ? upload(files[0])
          : setError("Choose one image at a time.")
      }
    >
      {busy ? (
        <Loader2 className="animate-spin" size={18} />
      ) : logo ? (
        <ImagePlus size={21} />
      ) : (
        <Upload size={18} />
      )}
      {busy ? "Uploading…" : logo ? "Add logo" : "Choose a banner"}
      {!logo && !busy && (
        <span className="text-xs font-normal text-[#526964]">
          1200 × 628 px recommended
        </span>
      )}
    </MediaDropzone>
  )
  return (
    <div
      aria-busy={busy}
      className={logo ? "flex items-center gap-4" : "space-y-3"}
    >
      {logo && picker}
      <div className="min-w-0 space-y-1">
        <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          {label}
          {logo && (
            <span className="rounded bg-[#e9f3ed] px-1.5 py-0.5 text-[11px] font-medium text-[#245c4c]">
              Required
            </span>
          )}
        </h3>
        <p className="text-[13px] leading-5 text-[#526964]">
          {logo
            ? "Use a square image, ideally 272 × 272 px."
            : "Shown when someone shares your listing."}
        </p>
        {logo && <p className="text-xs text-[#526964]">Up to 5 MB per image</p>}
        {error && (
          <p role="alert" className="pt-1 text-[13px] text-[#9a382e]">
            {error}{" "}
            {retry && (
              <Button
                variant="ghost"
                size="auto"
                type="button"
                className="font-semibold underline underline-offset-2"
                onClick={() => {
                  if (retry) void upload(retry)
                }}
              >
                Retry
              </Button>
            )}
          </p>
        )}
      </div>
      {!logo && picker}
    </div>
  )
}
