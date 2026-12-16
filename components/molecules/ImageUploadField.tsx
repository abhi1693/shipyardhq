"use client"

import { Skeleton } from "@/components/atoms/skeleton"
import { Button } from "@/components/atoms/button"
import { useState } from "react"
import { ExternalLink, ImagePlus, Upload, X } from "lucide-react"
import { useFormContext, useWatch } from "react-hook-form"
import { ListingImagePreview } from "./ListingImagePreview"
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
  const pickerProps = {
    pending: busy,
    onFiles: (files: File[]) => {
      if (files.length === 1) void upload(files[0])
      else setError("Choose one image at a time.")
    },
  }
  const shape = logo
    ? "size-20 sm:size-24 shrink-0"
    : "w-full " + (value || busy ? "aspect-[1200/628] max-h-64" : "min-h-28")
  const picker = value ? (
    <div
      className={`relative overflow-hidden rounded-md border border-[#dbe5df] bg-white ${shape}`}
    >
      <ListingImagePreview
        src={value}
        alt={label}
        sizes={logo ? "96px" : "(min-width: 1280px) 32vw, 90vw"}
      />
    </div>
  ) : busy ? (
    <Skeleton className={shape} />
  ) : (
    <MediaDropzone {...pickerProps} className={shape} label={`Upload ${label}`}>
      {logo ? <ImagePlus size={21} /> : <Upload size={18} />}
      {logo ? "Add logo" : "Choose a banner"}
      {!logo && (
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
        {busy && (
          <span className="sr-only" role="status">
            Uploading {label}
          </span>
        )}
        {busy && !value && (
          <div className="pt-1">
            <Skeleton className="h-8 w-32 max-w-full" />
          </div>
        )}
        {value && (
          <div className="flex flex-wrap items-center gap-1 pt-1">
            <MediaDropzone {...pickerProps} label={`Replace ${label}`} compact>
              Replace
            </MediaDropzone>
            <Button asChild variant="ghost" size="icon" className="size-8">
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${label}`}
                title="Open image"
              >
                <ExternalLink aria-hidden size={14} />
              </a>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              type="button"
              className="size-8 hover:bg-red-50 hover:text-red-700"
              aria-label={`Remove ${label}`}
              title="Remove image"
              disabled={busy}
              onClick={remove}
            >
              <X aria-hidden size={16} />
            </Button>
          </div>
        )}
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
