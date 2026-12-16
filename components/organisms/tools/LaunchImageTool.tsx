"use client"
import { Slider } from "@/components/atoms/slider"
import { useCallback, useEffect, useState } from "react"
import { Input } from "@/components/atoms/input"
import { Button } from "@/components/atoms/button"
import {
  ToolSelect,
  ToolField,
  ToolInputPanel,
  ToolPanel,
  ToolMetric,
} from "./ToolWorkspaceUi"
import { ToolResultSkeleton } from "./ToolResultSkeleton"
import {
  imageDimensions,
  type ImageToolSlug,
  type ResizeBy,
} from "@/lib/tools/image-export"

const formats = [
  ["image/webp", "WebP"],
  ["image/jpeg", "JPEG"],
  ["image/png", "PNG"],
] as const
const cropRatios = [
  ["1:1", "Square"],
  ["16:9", "Wide"],
  ["4:3", "Landscape"],
  ["4:5", "Portrait"],
  ["9:16", "Vertical"],
] as const

type Exported = {
  url: string
  width: number
  height: number
  size: number
  filename: string
}
export function LaunchImageTool({ slug }: { slug: ImageToolSlug }) {
  const [file, setFile] = useState<File | null>(null),
    [width, setWidth] = useState(slug === "favicon-png-generator" ? 48 : 960),
    [quality, setQuality] = useState(80),
    [position, setPosition] = useState(50)
  const [resizeBy, setResizeBy] = useState<ResizeBy>("Width")
  const [cropRatio, setCropRatio] = useState("1:1")
  const [format, setFormat] = useState(
    slug === "image-format-converter" ? "image/png" : "image/webp",
  )
  const [ratioWidth, ratioHeight] = cropRatio.split(":").map(Number)
  const aspectRatio = ratioWidth / ratioHeight
  const [output, setOutput] = useState<Exported | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false)
  useEffect(
    () => () => {
      if (output) URL.revokeObjectURL(output.url)
    },
    [output],
  )
  const optimize = slug === "web-image-optimizer",
    resize = slug === "landing-image-resizer",
    favicon = slug === "favicon-png-generator"
  const convert = slug === "image-format-converter"
  const crop = slug === "image-cropper"
  const social = slug === "open-graph-image-maker"
  const mime = optimize || convert ? format : "image/png"
  const previewRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !file) return
      const url = URL.createObjectURL(file)
      img.src = url
      return () => URL.revokeObjectURL(url)
    },
    [file],
  )

  function resetResult() {
    setOutput(null)
    setError("")
  }
  async function generate() {
    if (!file) return
    setBusy(true)
    setError("")
    setOutput(null)
    let bitmap: ImageBitmap | undefined
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 25_000_000
      )
        throw new Error("Choose a JPEG, PNG or WebP image under 25 MB.")
      bitmap = await createImageBitmap(file)
      const iw = bitmap.width,
        ih = bitmap.height
      const { width: w, height: h } = imageDimensions(
        slug,
        iw,
        ih,
        width,
        resizeBy,
        aspectRatio,
      )
      const canvas = document.createElement("canvas")
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error("Canvas export is unavailable in this browser.")
      ctx.imageSmoothingQuality = "high"
      if (mime === "image/jpeg") {
        ctx.fillStyle = "#fff"
        ctx.fillRect(0, 0, w, h)
      }
      const factor = favicon
        ? Math.min(w / iw, h / ih)
        : Math.max(w / iw, h / ih)
      const dw = resize || optimize || convert ? w : iw * factor,
        dh = resize || optimize || convert ? h : ih * factor
      const offset = favicon ? 0.5 : position / 100
      ctx.drawImage(bitmap, (w - dw) * offset, (h - dh) * offset, dw, dh)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mime, quality / 100),
      )
      if (!blob || blob.type !== mime)
        throw new Error("This browser cannot export the selected image format.")
      const ext = mime === "image/jpeg" ? "jpg" : mime.slice(6)
      setOutput({
        url: URL.createObjectURL(blob),
        width: w,
        height: h,
        size: blob.size,
        filename: `${file.name.replace(/\.[^.]+$/, "")}-${w}x${h}.${ext}`,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to decode this image.")
    } finally {
      bitmap?.close()
      setBusy(false)
    }
  }
  return (
    <div className="space-y-5">
      <ToolInputPanel>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void generate()
          }}
        >
          <fieldset
            disabled={busy}
            onChange={resetResult}
            className="space-y-4"
          >
            <ToolField
              label="Image file"
              htmlFor="launch-image"
              hint="JPEG, PNG or WebP · up to 25 MB"
            >
              <Input
                id="launch-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </ToolField>
            {resize && (
              <>
                <ToolField label="Resize by" htmlFor="resize-by">
                  <ToolSelect
                    id="resize-by"
                    value={resizeBy}
                    options={[
                      ["Width", "Width"],
                      ["Height", "Height"],
                      ["Percentage", "Percentage"],
                    ]}
                    onValueChange={(value) => {
                      setResizeBy(value as ResizeBy)
                      setWidth(value === "Percentage" ? 50 : 960)
                      resetResult()
                    }}
                  />
                </ToolField>
                <ToolField
                  label={
                    resizeBy === "Percentage"
                      ? "Scale (%)"
                      : `Output ${resizeBy.toLowerCase()} (pixels)`
                  }
                  htmlFor="image-width"
                >
                  <Input
                    type="number"
                    id="image-width"
                    value={width || ""}
                    min={1}
                    max={16384}
                    required
                    onChange={(e) => setWidth(Number(e.target.value))}
                  />
                </ToolField>
              </>
            )}
            {favicon && (
              <ToolField label="Icon size" htmlFor="icon-size">
                <ToolSelect
                  id="icon-size"
                  value={String(width)}
                  disabled={busy}
                  onValueChange={(value) => {
                    setWidth(Number(value))
                    setOutput(null)
                    setError("")
                  }}
                  options={[16, 32, 48, 96, 192, 512].map((size) => [
                    String(size),
                    `${size} × ${size}`,
                  ])}
                />
              </ToolField>
            )}
            {(optimize || convert) && (
              <ToolField
                label="Export format"
                htmlFor="image-format"
                hint={
                  mime === "image/jpeg"
                    ? "Transparent areas become white"
                    : undefined
                }
              >
                <ToolSelect
                  id="image-format"
                  value={format}
                  options={optimize ? formats.slice(0, 2) : formats}
                  onValueChange={(v) => {
                    setFormat(v)
                    resetResult()
                  }}
                />
              </ToolField>
            )}
            {(optimize || convert) && mime !== "image/png" && (
              <ToolField
                label={`Quality · ${quality}%`}
                htmlFor="image-quality"
              >
                <Slider
                  id="image-quality"
                  min={1}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                />
              </ToolField>
            )}
            {crop && (
              <ToolField label="Aspect ratio" htmlFor="crop-ratio">
                <ToolSelect
                  id="crop-ratio"
                  value={cropRatio}
                  options={cropRatios.map(([ratio, name]) => [
                    ratio,
                    `${ratio} · ${name}`,
                  ])}
                  onValueChange={(v) => {
                    setCropRatio(v)
                    resetResult()
                  }}
                />
              </ToolField>
            )}
            {(crop || social) &&
              file &&
              ["image/jpeg", "image/png", "image/webp"].includes(file.type) &&
              file.size <= 25_000_000 && (
                <div className="mx-auto w-full max-w-80">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={previewRef}
                    alt="Live crop preview"
                    className="block w-full rounded-md object-cover"
                    style={{
                      aspectRatio: social ? 1200 / 630 : aspectRatio,
                      objectPosition: `${position}% ${position}%`,
                    }}
                  />
                </div>
              )}
            {(social || crop) && (
              <ToolField
                label={`Crop position · ${position}%`}
                htmlFor="crop-position"
                hint="Slide to choose which part of the image to keep"
              >
                <Slider
                  id="crop-position"
                  min={0}
                  max={100}
                  value={position}
                  onChange={(e) => setPosition(Number(e.target.value))}
                />
              </ToolField>
            )}
            <Button type="submit" pending={busy} disabled={!file}>
              {optimize
                ? "Compress image"
                : resize
                  ? "Resize image"
                  : convert
                    ? "Convert image"
                    : crop
                      ? "Crop image"
                      : "Generate image"}
            </Button>
          </fieldset>
        </form>
        {error && (
          <p role="alert" className="mt-3 text-red-700">
            {error}
          </p>
        )}
      </ToolInputPanel>
      {busy && <ToolResultSkeleton title="Export preview" image />}
      {output && file && (
        <ToolPanel
          id="image-output"
          title="Export preview"
          description={output.filename}
          action={
            <a
              className="tools-button"
              href={output.url}
              download={output.filename}
            >
              Download image
            </a>
          }
        >
          <div className="tool-metrics mb-5">
            <ToolMetric
              label="Dimensions"
              value={`${output.width} × ${output.height}`}
              detail="pixels"
            />
            <ToolMetric
              label="Original file"
              value={`${(file.size / 1024).toFixed(1)} KiB`}
            />
            <ToolMetric
              label="Exported file"
              value={`${(output.size / 1024).toFixed(1)} KiB`}
              detail={
                output.size === file.size
                  ? "Same size as original"
                  : `${Number(((Math.abs(output.size - file.size) / file.size) * 100).toFixed(1))}% ${output.size < file.size ? "smaller" : "larger"} than original`
              }
            />
          </div>
          {/* The preview is an in-memory browser export. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={output.url}
            width={output.width}
            height={output.height}
            alt="Exported artwork preview"
            className="mx-auto max-h-80 max-w-full rounded-md object-contain"
          />
        </ToolPanel>
      )}
    </div>
  )
}
