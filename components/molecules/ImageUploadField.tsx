"use client"

import { useState } from "react"
import { ExternalLink, ImagePlus, Loader2, Upload, X } from "lucide-react"
import { useFormContext, useWatch } from "react-hook-form"
import { Image } from "@/components/atoms/image"
import { MediaDropzone } from "./MediaDropzone"

export default function ImageUploadField({
  name,
  productId,
}: {
  name: "logo" | "bannerImage"
  productId?: string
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
    if (!file.type.startsWith("image/"))
      return setError("Choose an image file.")
    if (file.size > 5 * 1024 * 1024)
      return setError("Choose an image under 5 MB.")
    setError("")
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append("file", file)
      fd.append("folder", logo ? "logos" : "banners")
      if (productId) fd.append("productId", productId)
      const res = await fetch("/api/uploads", { method: "POST", body: fd })
      if (res.status === 401) return setError("Sign in again to upload images.")
      if (!res.ok) throw new Error()
      const { url } = await res.json()
      if (!url) throw new Error()
      setValue(name, url, { shouldDirty: true, shouldValidate: true })
    } catch {
      setRetry(file)
      setError("Upload failed. Try again in a moment.")
    } finally {
      setBusy(false)
    }
  }
  async function remove() {
    setBusy(true)
    setError("")
    try {
      await fetch("/api/uploads?" + new URLSearchParams({ url: value }), {
        method: "DELETE",
      })
    } catch {
      // External images may only be removed from the listing.
    } finally {
      setValue(name, "", { shouldDirty: true, shouldValidate: true })
      setBusy(false)
    }
  }
  const shape = logo
    ? "size-24 shrink-0"
    : "w-full " + (value ? "aspect-[1200/628]" : "min-h-28")
  const picker = value ? (
    <div
      className={`relative overflow-hidden rounded-md border border-[#dbe5df] bg-white ${shape}`}
    >
      <Image
        src={value}
        alt={label}
        fill
        className="object-contain"
        quality={95}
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
        <button
          type="button"
          className="grid size-7 place-items-center rounded bg-white/95 shadow-sm hover:bg-red-50 hover:text-red-700"
          aria-label={`Remove ${label}`}
          disabled={busy}
          onClick={remove}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  ) : (
    <MediaDropzone
      className={shape}
      label={`Upload ${label}`}
      disabled={busy}
      onFiles={(files) => upload(files[0])}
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
              <button
                type="button"
                className="font-semibold underline underline-offset-2"
                onClick={() => {
                  if (retry) void upload(retry)
                }}
              >
                Retry
              </button>
            )}
          </p>
        )}
      </div>
      {!logo && picker}
    </div>
  )
}
