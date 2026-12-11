"use client"

import { useEffect, useMemo, useState } from "react"
import { ImageIcon } from "lucide-react"

import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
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

const inputClassName =
  "h-10 border-slate-300 bg-white text-slate-950 focus-visible:border-[#0051d5] focus-visible:ring-[#0051d5]/20"

export function OpenGraphSocialPreviewGeneratorTool() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [url, setUrl] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [siteName, setSiteName] = useState("")
  const [twitterCard, setTwitterCard] = useState<
    "summary" | "summary_large_image"
  >("summary_large_image")

  const code = useMemo(
    () =>
      generateOpenGraphTags({
        title,
        description,
        url,
        imageUrl,
        siteName,
        twitterCard,
      }),
    [description, imageUrl, siteName, title, twitterCard, url],
  )
  const [previewUrl, setPreviewUrl] = useState("")
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    },
    [previewUrl],
  )
  const titleLength = title.trim().length
  const descriptionLength = description.trim().length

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
              placeholder="Let students book an open lesson directly from your calendar."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="min-h-28 border-slate-300 bg-white text-slate-950 focus-visible:border-[#0051d5] focus-visible:ring-[#0051d5]/20"
              maxLength={300}
            />
          </ToolField>
          <ToolField htmlFor="og-url" label="Page URL" required>
            <Input
              id="og-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              className={inputClassName}
              placeholder="https://example.com/launch"
            />
          </ToolField>
          <ToolField htmlFor="og-image" label="Social image URL">
            <Input
              id="og-image"
              type="url"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              className={inputClassName}
              placeholder="https://example.com/social-card.png"
            />
          </ToolField>
          <ToolField
            htmlFor="og-local-image"
            label="Preview image (optional)"
            hint="The generated tags use the social image URL above."
          >
            <Input
              id="og-local-image"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0]
                setPreviewUrl(file ? URL.createObjectURL(file) : "")
              }}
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
        previewUrl,
      ) && (
        <div className="space-y-6" aria-live="polite">
          <ToolPanel
            id="open-graph-preview"
            title="Social card preview"
            description="Platforms can crop or restyle cards, so treat this as a close visual check."
            action={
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
            }
          >
            <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
              <div
                className="flex aspect-[1.91/1] items-center justify-center bg-slate-100 bg-cover bg-center"
                style={
                  previewUrl
                    ? { backgroundImage: `url("${previewUrl}")` }
                    : undefined
                }
                role="img"
                aria-label={
                  previewUrl
                    ? "Preview of the supplied social image"
                    : "Social image placeholder"
                }
              >
                {!previewUrl ? (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <ImageIcon className="size-9" aria-hidden="true" />
                    <span className="text-xs font-medium">
                      1200 × 630 recommended
                    </span>
                  </div>
                ) : null}
              </div>
              <div className="space-y-1 border-t border-slate-200 p-4">
                <p className="truncate text-xs uppercase tracking-wide text-slate-500">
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
              />
            }
          >
            <CopyableCode code={code} label="HTML meta tags" />
          </ToolPanel>
        </div>
      )}
    </ToolWorkspaceGrid>
  )
}
