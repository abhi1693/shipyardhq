"use client"

import { Skeleton } from "@/components/atoms/skeleton"
import { Button } from "@/components/atoms/button"
import { YouTubeThumbnail } from "@/components/molecules/YouTubeThumbnail"
import { useFormContext, useWatch } from "react-hook-form"
import { useState } from "react"
import {
  imageError,
  uploadListingImage,
  MAX_SCREENSHOTS,
} from "@/lib/productWizard/images"
import { normalizeLinkInput } from "@/lib/productWizard/transform"
import type { ProductWizardInputEdit } from "@/lib/productWizard/schema"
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
import { ListingImagePreview } from "@/components/molecules/ListingImagePreview"

export default function StepMedia({ productId }: { productId: string }) {
  const form = useFormContext<ProductWizardInputEdit>()
  const gallery =
    useWatch({ control: form.control, name: "galleryMedia" }) ?? []
  const [progress, setProgress] = useState<{
    total: number
    done: number
  } | null>(null)
  const [error, setError] = useState("")
  const remaining = MAX_SCREENSHOTS - gallery.length
  const pendingCount = progress?.total ?? 0
  const hasTiles = gallery.length + pendingCount > 0
  function setGallery(next: string[]) {
    setError("")
    form.setValue("galleryMedia", next, {
      shouldDirty: true,
      shouldValidate: true,
    })
  }
  async function uploadFiles(files: File[]) {
    if (progress || !files.length) return
    if (files.length > remaining)
      return setError(
        `Choose up to ${remaining} more ${remaining === 1 ? "screenshot" : "screenshots"}.`,
      )
    for (const file of files) {
      const message = imageError(file)
      if (message) return setError(message)
    }
    setError("")
    setProgress({ total: files.length, done: 0 })
    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          return await uploadListingImage(file, productId, "media")
        } finally {
          setProgress((prev) => prev && { ...prev, done: prev.done + 1 })
        }
      }),
    )
    const urls = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    )
    if (urls.length) setGallery([...gallery, ...urls])
    const failures = files.length - urls.length
    if (failures)
      setError(
        failures === 1
          ? "One image couldn’t be uploaded. Check the file and try again."
          : `${failures} uploads failed. Check the files and try again.`,
      )
    setProgress(null)
  }

  return (
    <div className="space-y-5 text-[#182e33]">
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
          <span role="status" className="text-xs text-[#526964] tabular-nums">
            {progress
              ? `Uploading ${progress.done} of ${progress.total}…`
              : `${gallery.length} of ${MAX_SCREENSHOTS}`}
          </span>
        </div>
        {form.formState.errors.galleryMedia?.message && (
          <p role="alert" className="text-sm text-destructive">
            {form.formState.errors.galleryMedia.message}
          </p>
        )}
        {error ? (
          <div
            role="alert"
            className="rounded-md border border-[#ffdad6] bg-[#ffdad6]/40 px-3 py-2 text-sm text-[#93000a]"
          >
            {error}
          </div>
        ) : null}

        <div
          aria-busy={!!progress}
          className={hasTiles ? "grid grid-cols-2 gap-2 sm:grid-cols-3" : ""}
        >
          {gallery.map((media, index) => (
            <div
              key={media}
              className="relative aspect-video overflow-hidden rounded-md border border-[#dbe5df] bg-[#f7faf8]"
            >
              <ListingImagePreview
                src={media}
                alt={`Screenshot ${index + 1}`}
                sizes="(min-width: 1280px) 32vw, 90vw"
              />

              <Button
                variant="ghost"
                size="auto"
                type="button"
                disabled={!!progress}
                aria-label={`Remove screenshot ${index + 1}`}
                className="absolute top-1 right-1 grid size-7 place-items-center rounded bg-white/95 shadow-sm hover:bg-red-50 hover:text-red-700"
                onClick={() =>
                  setGallery(gallery.filter((url) => url !== media))
                }
              >
                <X size={16} />
              </Button>
            </div>
          ))}
          {Array.from({ length: pendingCount }, (_, i) => (
            <Skeleton
              key={i}
              className="aspect-video w-full rounded-md border border-[#dbe5df]"
            />
          ))}
          {remaining > pendingCount && (
            <MediaDropzone
              disabled={!!progress}
              multiple
              label="Upload screenshots"
              className={hasTiles ? "w-full aspect-video" : "w-full min-h-28"}
              onFiles={uploadFiles}
            >
              {hasTiles ? <Plus size={18} /> : <Images size={20} />}
              {hasTiles ? "Add more" : "Choose screenshots"}
              {!hasTiles && (
                <span className="text-xs font-normal text-[#526964]">
                  Or drop up to {MAX_SCREENSHOTS} images here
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
                    type="url"
                    placeholder="https://youtube.com/watch?v=..."
                    {...field}
                    onBlur={(e) => {
                      const raw = e.currentTarget.value ?? ""
                      const next = normalizeLinkInput(raw)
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
