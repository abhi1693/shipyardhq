"use client"

import { YouTubeThumbnail } from "@/components/molecules/YouTubeThumbnail"
import { useFormContext, useWatch } from "react-hook-form"
import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Images, Link2, Plus, X } from "lucide-react"
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/atoms/form"
import { Input } from "@/components/atoms/input"
import ImageUploadField from "@/components/molecules/ImageUploadField"
import { MediaDropzone } from "@/components/molecules/MediaDropzone"
import { Image } from "@/components/atoms/image"
type GalleryMedia = { id: string; imageUrl: string }
type UploadProgress = { total: number; done?: number } | null

const MAX_BYTES = 5 * 1024 * 1024 // 5MB

function normalizeGenericUrl(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed.replace(/^\/+/, "")}`
}

export default function StepMedia({
  productId,
  productSlug,
  galleryMedia = [],
  canEditGallery = false,
  maxGallery = 6,
}: {
  productId?: string
  productSlug?: string
  galleryMedia?: GalleryMedia[]
  canEditGallery?: boolean
  maxGallery?: number
}) {
  const router = useRouter()
  const form = useFormContext()
  const draftGalleryUrls = useWatch({
    control: form.control,
    name: "galleryMedia" as any,
  }) as string[] | undefined
  const draftGalleryMedia = useMemo(() => {
    const urls = Array.isArray(draftGalleryUrls) ? draftGalleryUrls : []
    return urls
      .filter((url) => typeof url === "string" && url.length)
      .map((url) => ({ id: url, imageUrl: url }))
  }, [draftGalleryUrls])
  const [busy, setBusy] = useState<null | "upload" | "delete">(null)
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>(null)
  const [deletingUrl, setDeletingUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isDraftMode = !productSlug
  const effectiveMedia = isDraftMode ? draftGalleryMedia : galleryMedia
  const remaining = Math.max(0, (maxGallery ?? 6) - effectiveMedia.length)
  const canEdit = isDraftMode ? true : canEditGallery
  const canUpload =
    remaining > 0 && (isDraftMode ? Boolean(productId) : canEditGallery)

  function validateAndSliceFiles(files: FileList | File[]) {
    const all = Array.from(files || [])
    const selected = all.slice(0, remaining)
    if (!selected.length)
      return { selected: [] as File[], error: null as string | null }

    const invalidType = selected.find((f) => !f.type?.startsWith("image/"))
    if (invalidType) {
      return {
        selected: [] as File[],
        error: `Only images allowed (got ${invalidType.type || "unknown"}).`,
      }
    }

    const tooLarge = selected.find((f) => f.size > MAX_BYTES)
    if (tooLarge) {
      return {
        selected: [] as File[],
        error: `File too large (max 5MB): ${tooLarge.name || "image"}.`,
      }
    }

    return { selected, error: null as string | null }
  }

  async function uploadDraftFiles(files: FileList | File[]) {
    if (!productId) {
      setError("Missing product ID for uploads")
      return
    }
    if (!files || remaining === 0) return

    setBusy("upload")
    setUploadProgress(null)
    setError(null)
    try {
      const { selected, error: validationError } = validateAndSliceFiles(files)
      if (validationError) {
        setError(validationError)
        return
      }
      setUploadProgress({ total: selected.length, done: 0 })
      const results = await Promise.allSettled(
        selected.map(async (file) => {
          try {
            const fd = new FormData()
            fd.append("file", file)
            fd.append("folder", "media")
            fd.append("productId", productId)
            const res = await fetch("/api/uploads", {
              method: "POST",
              body: fd,
            })
            if (!res.ok) throw new Error()
            const { url } = await res.json()
            if (!url) throw new Error()
            return url as string
          } finally {
            setUploadProgress((prev) =>
              prev
                ? { ...prev, done: Math.min(prev.total, (prev.done ?? 0) + 1) }
                : prev,
            )
          }
        }),
      )
      const uploadedUrls = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      )
      const failures = results.filter((result) => result.status === "rejected")
      if (failures.length) {
        setError(
          failures.length === 1
            ? "One screenshot couldn’t upload. Try that file again."
            : `${failures.length} screenshots couldn’t upload. Try those files again.`,
        )
      }
      if (uploadedUrls.length) {
        const current =
          (form.getValues("galleryMedia" as any) as string[]) || []
        const next = Array.from(new Set([...current, ...uploadedUrls])).slice(
          0,
          maxGallery,
        )
        form.setValue("galleryMedia" as any, next as any, {
          shouldDirty: true,
          shouldValidate: true,
        })
      }
    } catch {
      setError("Couldn’t upload screenshots. Try again in a moment.")
    } finally {
      setBusy(null)
      setUploadProgress(null)
    }
  }

  async function removeDraftUrl(url: string) {
    setBusy("delete")
    setDeletingUrl(url)
    setError(null)
    try {
      const qp = new URLSearchParams({ url })
      const res = await fetch(`/api/uploads?${qp.toString()}`, {
        method: "DELETE",
      })
      if (!res.ok && res.status !== 204) throw new Error()
      const current = (form.getValues("galleryMedia" as any) as string[]) || []
      form.setValue(
        "galleryMedia" as any,
        current.filter((u) => u !== url) as any,
        { shouldDirty: true, shouldValidate: true },
      )
    } catch {
      setError("Couldn’t remove the screenshot. Try again.")
    } finally {
      setDeletingUrl(null)
      setBusy(null)
    }
  }

  async function uploadSavedFiles(files: FileList | File[]) {
    if (!productSlug || !canEditGallery || remaining === 0) return

    setBusy("upload")
    setUploadProgress(null)
    setError(null)
    try {
      const { selected, error: validationError } = validateAndSliceFiles(files)
      if (validationError) {
        setError(validationError)
        return
      }
      const fd = new FormData()
      setUploadProgress({ total: selected.length })
      for (const file of selected) {
        fd.append("file", file)
      }
      const res = await fetch(`/api/products/${productSlug}/media`, {
        method: "POST",
        body: fd,
      })
      if (!res.ok) throw new Error()
      router.refresh()
    } catch {
      setError("Couldn’t upload screenshots. Try again in a moment.")
    } finally {
      setBusy(null)
      setUploadProgress(null)
    }
  }

  async function removeSavedMedia(id: string) {
    if (!productSlug || !canEditGallery) return

    setBusy("delete")
    setDeletingUrl(id)
    setError(null)
    try {
      const res = await fetch(`/api/products/${productSlug}/media/${id}`, {
        method: "DELETE",
      })
      if (!res.ok && res.status !== 204) throw new Error()
      router.refresh()
    } catch {
      setError("Couldn’t remove the screenshot. Try again.")
    } finally {
      setDeletingUrl(null)
      setBusy(null)
    }
  }

  async function uploadFiles(files: FileList | File[]) {
    if (isDraftMode) return uploadDraftFiles(files)
    return uploadSavedFiles(files)
  }

  function uploadingText() {
    if (busy !== "upload") return null
    if (
      uploadProgress?.total &&
      uploadProgress.done !== null &&
      uploadProgress.done !== undefined
    ) {
      return `Uploading ${uploadProgress.done}/${uploadProgress.total}…`
    }
    if (uploadProgress?.total)
      return `Uploading ${uploadProgress.total} image${uploadProgress.total === 1 ? "" : "s"}…`
    return "Uploading…"
  }

  return (
    <div aria-busy={Boolean(busy)} className="space-y-5 text-[#182e33]">
      {(["logo", "bannerImage"] as const).map((name) => (
        <FormField
          key={name}
          name={name}
          control={form.control}
          render={() => (
            <FormItem
              className={
                name === "bannerImage" ? "border-t border-[#dbe5df] pt-5" : ""
              }
            >
              <ImageUploadField name={name} productId={productId} />
              <FormMessage />
            </FormItem>
          )}
        />
      ))}
      <section className="space-y-3 border-t border-[#dbe5df] pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Screenshots</h3>
          <span className="text-xs text-[#526964] tabular-nums">
            {effectiveMedia.length} of {maxGallery}
          </span>
        </div>
        {error ? (
          <div
            role="alert"
            className="rounded-md border border-[#ffdad6] bg-[#ffdad6]/40 px-3 py-2 text-sm text-[#93000a]"
          >
            {error}
          </div>
        ) : null}

        {!canUpload && isDraftMode && !productId ? (
          <div className="mb-4 rounded-lg border border-[#dbe5df] bg-[#f7faf8] px-3 py-2 text-sm text-[#526964]">
            Save your draft to upload screenshots.
          </div>
        ) : null}

        <div
          className={
            effectiveMedia.length ? "grid grid-cols-2 gap-2 sm:grid-cols-3" : ""
          }
        >
          {effectiveMedia.map((media, index) => (
            <div
              key={media.id}
              className="relative aspect-video overflow-hidden rounded-md border border-[#dbe5df] bg-[#f7faf8]"
            >
              <Image
                src={media.imageUrl}
                alt={`Screenshot ${index + 1}`}
                fill
                className="object-contain"
                quality={95}
              />
              {canEdit && (
                <button
                  type="button"
                  disabled={!!busy}
                  aria-label={`Remove screenshot ${index + 1}`}
                  className="absolute top-1 right-1 grid size-7 place-items-center rounded bg-white/95 shadow-sm hover:bg-red-50 hover:text-red-700"
                  onClick={() =>
                    isDraftMode
                      ? removeDraftUrl(media.imageUrl)
                      : removeSavedMedia(media.id)
                  }
                >
                  {deletingUrl === media.id ||
                  deletingUrl === media.imageUrl ? (
                    <span className="size-3 animate-spin rounded-full border border-t-transparent" />
                  ) : (
                    <X size={16} />
                  )}
                </button>
              )}
            </div>
          ))}
          {canUpload && (
            <MediaDropzone
              disabled={!!busy}
              multiple
              label="Upload screenshots"
              className={effectiveMedia.length ? "aspect-video" : "min-h-28"}
              onFiles={uploadFiles}
            >
              {effectiveMedia.length ? (
                <Plus size={18} />
              ) : (
                <Images size={20} />
              )}
              {busy === "upload"
                ? uploadingText()
                : effectiveMedia.length
                  ? "Add more"
                  : "Choose screenshots"}
              {!effectiveMedia.length && !busy && (
                <span className="text-xs font-normal text-[#526964]">
                  Or drop up to {maxGallery} images here
                </span>
              )}
            </MediaDropzone>
          )}
        </div>
      </section>
      <div className="border-t border-[#dbe5df] pt-5">
        <FormField
          name="videoUrl"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-semibold!">
                Product video URL
              </FormLabel>
              <div className="relative">
                <Link2
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#74777d]"
                  aria-hidden="true"
                />
                <FormControl>
                  <Input
                    className="min-h-10! rounded-md! border-[#bdcdc5] bg-white pl-10 focus-visible:border-[#38816b]! focus-visible:shadow-none! focus-visible:ring-[#38816b]/15"
                    placeholder="https://youtube.com/watch?v=..."
                    {...field}
                    onBlur={(e) => {
                      const raw = e.currentTarget.value ?? ""
                      const next = normalizeGenericUrl(raw)
                      if (next !== raw) field.onChange(next)
                      field.onBlur()
                    }}
                  />
                </FormControl>
              </div>
              <FormMessage />
              <div className="mt-1 max-w-48 empty:hidden">
                <YouTubeThumbnail url={field.value} />
              </div>
            </FormItem>
          )}
        />
      </div>
    </div>
  )
}
