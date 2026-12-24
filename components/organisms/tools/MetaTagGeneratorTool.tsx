"use client"

import { Checkbox } from "@/components/atoms/checkbox"
import { useMemo, useState } from "react"

import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import { escapeHtmlAttribute } from "@/lib/tools/generators"

import {
  CopyableCode,
  ToolField,
  ToolMetric,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "./ToolWorkspaceUi"

export function MetaTagGeneratorTool() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [canonical, setCanonical] = useState("")
  const [author, setAuthor] = useState("")
  const [language, setLanguage] = useState("")
  const [index, setIndex] = useState(true)
  const [follow, setFollow] = useState(true)

  const canonicalValid = useMemo(() => {
    try {
      return ["http:", "https:"].includes(new URL(canonical).protocol)
    } catch {
      return false
    }
  }, [canonical])
  const completeFields = [
    title.trim(),
    description.trim(),
    canonicalValid,
  ].filter(Boolean).length
  const output = useMemo(() => {
    const lines = [
      '<meta charset="utf-8" />',
      '<meta name="viewport" content="width=device-width, initial-scale=1" />',
      title.trim() ? `<title>${escapeHtmlAttribute(title.trim())}</title>` : "",
      description.trim()
        ? `<meta name=\"description\" content=\"${escapeHtmlAttribute(description.trim())}\" />`
        : "",
      `<meta name=\"robots\" content=\"${index ? "index" : "noindex"}, ${follow ? "follow" : "nofollow"}\" />`,
      canonicalValid
        ? `<link rel=\"canonical\" href=\"${escapeHtmlAttribute(canonical.trim())}\" />`
        : "",
      author.trim()
        ? `<meta name=\"author\" content=\"${escapeHtmlAttribute(author.trim())}\" />`
        : "",
      language.trim()
        ? `<meta http-equiv=\"content-language\" content=\"${escapeHtmlAttribute(language.trim())}\" />`
        : "",
    ]
    return lines.filter(Boolean).join("\n")
  }, [
    author,
    canonical,
    canonicalValid,
    description,
    follow,
    index,
    language,
    title,
  ])

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel
        action={
          <>
            <ToolStatusBadge tone={completeFields === 3 ? "good" : "warning"}>
              {completeFields}/3 complete
            </ToolStatusBadge>
            {!index ? (
              <ToolStatusBadge tone="warning">Noindex enabled</ToolStatusBadge>
            ) : null}
          </>
        }
      >
        <div className="space-y-5">
          <ToolField
            htmlFor="meta-title"
            label="SEO title"
            hint={`${title.length}/60`}
            required
          >
            <Input
              id="meta-title"
              required
              placeholder="Studio Calendar — Online booking for tutors"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="h-10 border-slate-300 bg-white"
              maxLength={120}
            />
          </ToolField>
          <ToolField
            htmlFor="meta-description"
            label="Meta description"
            hint={`${description.length}/160`}
            required
          >
            <Textarea
              id="meta-description"
              required
              placeholder="Describe who the product serves and what they can do with it."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="min-h-28 border-slate-300 bg-white"
              maxLength={320}
            />
          </ToolField>
          <ToolField
            htmlFor="meta-canonical"
            label="Canonical URL"
            required
            error={
              canonical && !canonicalValid
                ? "Enter an absolute HTTP or HTTPS URL."
                : undefined
            }
          >
            <Input
              id="meta-canonical"
              required
              placeholder="https://example.com/product"
              type="url"
              value={canonical}
              onChange={(event) => setCanonical(event.target.value)}
              className="h-10 border-slate-300 bg-white"
              aria-invalid={Boolean(canonical && !canonicalValid)}
              aria-describedby={
                canonical && !canonicalValid
                  ? "meta-canonical-error"
                  : undefined
              }
            />
          </ToolField>
          <div className="grid gap-5 sm:grid-cols-2">
            <ToolField htmlFor="meta-author" label="Author" hint="Optional">
              <Input
                id="meta-author"
                placeholder="Your name or organization"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                className="h-10 border-slate-300 bg-white"
              />
            </ToolField>
            <ToolField
              htmlFor="meta-language"
              label="Language code"
              hint="BCP 47"
            >
              <Input
                id="meta-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                placeholder="en-US"
                className="h-10 border-slate-300 bg-white"
              />
            </ToolField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-medium">
              Allow indexing
              <Checkbox
                checked={index}
                onCheckedChange={(checked) => setIndex(checked === true)}
                className="size-4"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-medium">
              Allow link following
              <Checkbox
                checked={follow}
                onCheckedChange={(checked) => setFollow(checked === true)}
                className="size-4"
              />
            </label>
          </div>
        </div>
      </ToolInputPanel>
      {Boolean(
        title.trim() ||
        description.trim() ||
        canonical.trim() ||
        author.trim() ||
        language.trim() ||
        !index ||
        !follow,
      ) && (
        <div className="space-y-6">
          <ToolPanel id="meta-summary" title="Metadata checks">
            <div className="tool-metrics">
              <ToolMetric
                label="Title"
                value={title.length}
                detail="30–60 is a useful review range"
              />
              <ToolMetric
                label="Description"
                value={description.length}
                detail="120–160 is a useful review range"
              />
              <ToolMetric
                label="Robots"
                value={index ? "index" : "noindex"}
                detail={
                  follow ? "Links may be followed" : "nofollow is enabled"
                }
              />
            </div>
          </ToolPanel>
          <ToolPanel id="meta-output" title="Generated HTML">
            {completeFields === 3 ? (
              <CopyableCode code={output} label="Meta tags" />
            ) : (
              <p className="text-sm leading-6 text-slate-600">
                Complete the title, description and canonical URL to copy the
                tag set.
              </p>
            )}
          </ToolPanel>
        </div>
      )}
    </ToolWorkspaceGrid>
  )
}
