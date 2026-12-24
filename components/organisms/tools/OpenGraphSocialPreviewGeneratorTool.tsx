"use client"

import { useMemo, useState } from "react"
import { ImageIcon } from "lucide-react"

import { Image } from "@/components/atoms/image"
import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import { cn } from "@/lib/utils"
import { ToolImagePreview } from "./ToolImagePreview"
import {
  ToolSelect,
  CopyableCode,
  DownloadTextButton,
  ToolField,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "@/components/organisms/tools/ToolWorkspaceUi"
import { generateOpenGraphTags } from "@/lib/tools/generators"

const inputClassName = "h-10 border-slate-300 bg-white text-slate-950"

function isHttpUrl(value: string) {
  try {
    const url = new URL(value.trim())
    return ["http:", "https:"].includes(url.protocol)
  } catch {
    return false
  }
}

function RemoteSocialImage({
  url,
  compact,
}: {
  url: string
  compact: boolean
}) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    "loading",
  )

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden bg-slate-100",
        compact ? "size-24" : "aspect-[1.91/1] w-full",
      )}
    >
      {status === "loading" ? (
        <p
          className="absolute inset-0 grid place-items-center p-2 text-center text-xs text-slate-600"
          role="status"
        >
          Loading image preview
        </p>
      ) : null}
      {status === "error" ? (
        <p
          className="absolute inset-0 grid place-items-center p-2 text-center text-xs text-red-700"
          role="alert"
        >
          Image could not be loaded. Check its URL.
        </p>
      ) : null}
      <Image
        src={url}
        alt="Preview of the social image URL"
        unoptimized
        fill
        sizes={compact ? "96px" : "(max-width: 640px) 100vw, 640px"}
        className={cn("object-cover", status !== "loaded" && "opacity-0")}
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
      />
    </div>
  )
}

export function OpenGraphSocialPreviewGeneratorTool() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [url, setUrl] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [siteName, setSiteName] = useState("")
  const [twitterCard, setTwitterCard] = useState<
    "summary" | "summary_large_image"
  >("summary_large_image")

  const titleLength = title.trim().length
  const descriptionLength = description.trim().length
  const urlValid = isHttpUrl(url)
  const imageUrlValid = !imageUrl.trim() || isHttpUrl(imageUrl)
  const completeFields = [
    titleLength > 0,
    descriptionLength > 0,
    urlValid,
  ].filter(Boolean).length
  const ready = completeFields === 3 && imageUrlValid
  const compact = twitterCard === "summary"
  const code = useMemo(
    () =>
      generateOpenGraphTags({
        title: title.trim(),
        description: description.trim(),
        url: urlValid ? url.trim() : "",
        imageUrl: imageUrlValid ? imageUrl.trim() : "",
        siteName,
        twitterCard,
      }),
    [
      description,
      imageUrl,
      imageUrlValid,
      siteName,
      title,
      twitterCard,
      url,
      urlValid,
    ],
  )
  const [previewFile, setPreviewFile] = useState<File | null>(null)

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel>
        <div className="space-y-5">
          <ToolField
            htmlFor="og-title"
            label="Page title"
            hint={`${titleLength}/60`}
            required
          >
            <Input
              id="og-title"
              required
              placeholder="Studio Calendar — Online booking for tutors"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={inputClassName}
              maxLength={120}
            />
          </ToolField>
          <ToolField
            htmlFor="og-description"
            label="Description"
            hint={`${descriptionLength}/160`}
            required
          >
            <Textarea
              id="og-description"
              required
              placeholder="Let students book an open lesson directly from your calendar."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="min-h-28 border-slate-300 bg-white text-slate-950"
              maxLength={300}
            />
          </ToolField>
          <ToolField
            htmlFor="og-url"
            label="Page URL"
            required
            error={
              url.trim() && !urlValid
                ? "Enter an absolute HTTP or HTTPS URL."
                : undefined
            }
          >
            <Input
              id="og-url"
              required
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              className={inputClassName}
              placeholder="https://example.com/launch"
              aria-invalid={Boolean(url.trim() && !urlValid)}
              aria-describedby={
                url.trim() && !urlValid ? "og-url-error" : undefined
              }
            />
          </ToolField>
          <ToolField
            htmlFor="og-image"
            label="Social image URL"
            hint="Optional"
            error={
              imageUrl.trim() && !imageUrlValid
                ? "Enter an absolute HTTP or HTTPS URL."
                : undefined
            }
          >
            <Input
              id="og-image"
              type="url"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              className={inputClassName}
              placeholder="https://example.com/social-card.png"
              aria-invalid={Boolean(imageUrl.trim() && !imageUrlValid)}
              aria-describedby={
                imageUrl.trim() && !imageUrlValid ? "og-image-error" : undefined
              }
            />
          </ToolField>
          <ToolField
            htmlFor="og-local-image"
            label="Local preview image"
            hint="Optional override for this preview. Generated tags use the social image URL."
          >
            <Input
              id="og-local-image"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setPreviewFile(e.target.files?.[0] ?? null)}
            />
          </ToolField>
          <div className="grid gap-5 sm:grid-cols-2">
            <ToolField htmlFor="og-site-name" label="Site name">
              <Input
                id="og-site-name"
                placeholder="Studio Calendar"
                value={siteName}
                onChange={(event) => setSiteName(event.target.value)}
                className={inputClassName}
              />
            </ToolField>
            <ToolField htmlFor="twitter-card" label="X card style">
              <ToolSelect
                id="twitter-card"
                value={twitterCard}
                onValueChange={(value) =>
                  setTwitterCard(value as typeof twitterCard)
                }
                options={[
                  ["summary_large_image", "Large image"],
                  ["summary", "Compact"],
                ]}
              />
            </ToolField>
          </div>
        </div>
      </ToolInputPanel>
      {Boolean(
        title.trim() ||
        description.trim() ||
        url.trim() ||
        imageUrl.trim() ||
        siteName.trim() ||
        previewFile,
      ) && (
        <div className="space-y-6" aria-live="polite">
          <ToolPanel
            id="open-graph-preview"
            title="Social card preview"
            description="Illustrative X card layout. Platforms may crop or restyle shared links."
            action={
              <div className="flex flex-wrap gap-2">
                <ToolStatusBadge tone={ready ? "good" : "warning"}>
                  {ready ? "Ready to copy" : `${completeFields}/3 complete`}
                </ToolStatusBadge>
                {ready ? (
                  <ToolStatusBadge
                    tone={
                      titleLength > 60 || descriptionLength > 160
                        ? "warning"
                        : "good"
                    }
                  >
                    {titleLength > 60 || descriptionLength > 160
                      ? "May truncate"
                      : "Good length"}
                  </ToolStatusBadge>
                ) : null}
              </div>
            }
          >
            {previewFile ? (
              <p className="mb-3 text-xs text-slate-600">
                This preview uses your local file. The generated image tag uses
                the URL above.
              </p>
            ) : null}
            <div
              className={cn(
                "overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm",
                compact && "flex items-stretch",
              )}
            >
              {previewFile ? (
                <ToolImagePreview
                  file={previewFile}
                  alt="Preview of the supplied social image"
                  className={compact ? "size-24 shrink-0" : "aspect-[1.91/1]"}
                  cropPosition={50}
                />
              ) : imageUrl.trim() && imageUrlValid ? (
                <RemoteSocialImage
                  key={imageUrl.trim()}
                  url={imageUrl.trim()}
                  compact={compact}
                />
              ) : (
                <div
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500",
                    compact ? "size-24 shrink-0" : "aspect-[1.91/1]",
                  )}
                  role="img"
                  aria-label="Social image placeholder"
                >
                  <ImageIcon
                    className={compact ? "size-6" : "size-9"}
                    aria-hidden="true"
                  />
                  {!compact ? (
                    <span className="text-xs font-medium">
                      1200 × 630 recommended
                    </span>
                  ) : null}
                </div>
              )}
              <div
                className={cn(
                  "min-w-0 space-y-1 p-4",
                  compact
                    ? "flex-1 border-l border-slate-200"
                    : "border-t border-slate-200",
                )}
              >
                <p className="truncate text-xs font-medium text-slate-600">
                  {siteName || "Website"}
                </p>
                <p className="line-clamp-2 font-semibold text-slate-950">
                  {title || "Your page title"}
                </p>
                <p className="line-clamp-2 text-sm leading-5 text-slate-600">
                  {description || "Your social description appears here."}
                </p>
                <p className="truncate text-xs text-slate-500">{url}</p>
              </div>
            </div>
          </ToolPanel>

          <ToolPanel
            id="open-graph-code"
            title="Generated meta tags"
            description="Paste these tags inside your page's <head>."
            action={
              <DownloadTextButton
                content={code}
                filename="social-meta-tags.html"
                label="Download"
                mimeType="text/html;charset=utf-8"
                disabled={!ready}
              />
            }
          >
            {ready ? (
              <CopyableCode code={code} label="HTML meta tags" />
            ) : (
              <p className="text-sm leading-6 text-slate-600">
                Complete the title, description and page URL to copy the tag
                set.
                {imageUrl.trim() && !imageUrlValid
                  ? " Correct the social image URL too."
                  : ""}
              </p>
            )}
          </ToolPanel>
        </div>
      )}
    </ToolWorkspaceGrid>
  )
}
