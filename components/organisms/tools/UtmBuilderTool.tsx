"use client"

import { useMemo, useState } from "react"

import { Input } from "@/components/atoms/input"
import { buildCampaignUrl } from "@/lib/tools/campaign-url"

import {
  CopyableCode,
  CopyTextButton,
  ToolField,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "./ToolWorkspaceUi"

export function UtmBuilderTool() {
  const [websiteUrl, setWebsiteUrl] = useState("")
  const [source, setSource] = useState("")
  const [medium, setMedium] = useState("")
  const [campaign, setCampaign] = useState("")
  const [term, setTerm] = useState("")
  const [content, setContent] = useState("")

  const result = useMemo(() => {
    try {
      return {
        valid: true,
        url: buildCampaignUrl(websiteUrl, {
          source,
          medium,
          campaign,
          term,
          content,
        }),
        error: "",
      }
    } catch (error) {
      return {
        valid: false,
        url: "",
        error:
          error instanceof Error
            ? error.message
            : "Enter an absolute HTTP or HTTPS URL.",
      }
    }
  }, [campaign, content, medium, source, term, websiteUrl])

  const requiredComplete = Boolean(
    source.trim() && medium.trim() && campaign.trim(),
  )

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel
        action={
          <ToolStatusBadge
            tone={result.valid && requiredComplete ? "good" : "warning"}
          >
            {result.valid && requiredComplete
              ? "Ready"
              : websiteUrl.trim() && !result.valid
                ? "Check destination URL"
                : "Complete required fields"}
          </ToolStatusBadge>
        }
      >
        <div className="space-y-5">
          <ToolField
            htmlFor="utm-url"
            label="Destination URL"
            required
            error={
              websiteUrl.trim() && !result.valid ? result.error : undefined
            }
          >
            <Input
              id="utm-url"
              placeholder="https://example.com/launch"
              type="url"
              value={websiteUrl}
              onChange={(event) => setWebsiteUrl(event.target.value)}
              className="h-11 border-slate-300 bg-white"
              aria-invalid={Boolean(websiteUrl.trim()) && !result.valid}
              aria-describedby={
                websiteUrl.trim() && !result.valid ? "utm-url-error" : undefined
              }
            />
          </ToolField>
          <div className="grid gap-5 sm:grid-cols-2">
            <ToolField
              htmlFor="utm-source"
              label="Campaign source"
              hint="Required"
            >
              <Input
                id="utm-source"
                value={source}
                onChange={(event) => setSource(event.target.value)}
                placeholder="newsletter"
                className="h-10 border-slate-300 bg-white"
              />
            </ToolField>
            <ToolField
              htmlFor="utm-medium"
              label="Campaign medium"
              hint="Required"
            >
              <Input
                id="utm-medium"
                value={medium}
                onChange={(event) => setMedium(event.target.value)}
                placeholder="email"
                className="h-10 border-slate-300 bg-white"
              />
            </ToolField>
          </div>
          <ToolField
            htmlFor="utm-campaign"
            label="Campaign name"
            hint="Required"
          >
            <Input
              id="utm-campaign"
              value={campaign}
              onChange={(event) => setCampaign(event.target.value)}
              placeholder="summer_launch"
              className="h-10 border-slate-300 bg-white"
            />
          </ToolField>
          <div className="grid gap-5 sm:grid-cols-2">
            <ToolField htmlFor="utm-term" label="Campaign term" hint="Optional">
              <Input
                id="utm-term"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="founder_tools"
                className="h-10 border-slate-300 bg-white"
              />
            </ToolField>
            <ToolField
              htmlFor="utm-content"
              label="Campaign content"
              hint="Optional"
            >
              <Input
                id="utm-content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="header_cta"
                className="h-10 border-slate-300 bg-white"
              />
            </ToolField>
          </div>
        </div>
      </ToolInputPanel>
      {Boolean(websiteUrl.trim()) && (
        <div className="space-y-6" aria-live="polite">
          <ToolPanel
            id="utm-result"
            title="Campaign URL"
            description="Existing query parameters are preserved."
            action={
              <CopyTextButton
                text={requiredComplete ? result.url : ""}
                label="Copy URL"
              />
            }
          >
            <CopyableCode
              code={
                requiredComplete && result.url
                  ? result.url
                  : result.valid
                    ? "Complete the required fields to build a URL."
                    : result.error
              }
              label="Campaign URL"
              showHeader={false}
            />
          </ToolPanel>
          <ToolPanel id="utm-safety" title="Naming and privacy check">
            <ul className="space-y-3 text-sm leading-6 text-slate-600">
              <li>
                <strong className="text-slate-900">Normalized:</strong> spaces
                become underscores and letters become lowercase.
              </li>
              <li>
                <strong className="text-slate-900">Public:</strong> never
                include email addresses, customer IDs, tokens, or secrets in
                campaign parameters or destination URL.
              </li>
              <li>
                <strong className="text-slate-900">Signed links:</strong> adding
                parameters can invalidate a link signed against its full query
                string. Test the finished URL before sharing it.
              </li>
              <li>
                <strong className="text-slate-900">Transparent:</strong> this
                tool deliberately does not hide the destination behind a
                third-party shortener.
              </li>
            </ul>
          </ToolPanel>
        </div>
      )}
    </ToolWorkspaceGrid>
  )
}
