"use client"

import { DatePicker } from "@/components/atoms/date-picker"
import { Checkbox } from "@/components/atoms/checkbox"
import { useMemo, useState } from "react"

import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import {
  ToolSelect,
  CopyableCode,
  DownloadTextButton,
  ToolField,
  ToolMetric,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "@/components/organisms/tools/ToolWorkspaceUi"
import {
  generateXmlSitemap,
  parseSitemapUrls,
  type SitemapOptions,
} from "@/lib/tools/generators"

const exampleUrls = [
  "https://example.com/",
  "https://example.com/product",
  "https://example.com/pricing",
  "https://example.com/blog",
].join("\n")

export function XmlSitemapGeneratorTool() {
  const [rawUrls, setRawUrls] = useState("")
  const [changeFrequency, setChangeFrequency] = useState<
    NonNullable<SitemapOptions["changeFrequency"]> | "omit"
  >("weekly")
  const [priority, setPriority] = useState("0.8")
  const [includeLastModified, setIncludeLastModified] = useState(false)
  const [lastModified, setLastModified] = useState("")

  const parsed = useMemo(() => parseSitemapUrls(rawUrls), [rawUrls])
  const urls = parsed.valid.slice(0, 50000)
  const xml = useMemo(
    () =>
      generateXmlSitemap(urls, {
        changeFrequency:
          changeFrequency === "omit" ? undefined : changeFrequency,
        priority: priority === "" ? undefined : Number(priority),
        lastModified:
          includeLastModified && lastModified ? lastModified : undefined,
      }),
    [changeFrequency, includeLastModified, lastModified, priority, urls],
  )
  const tooMany = parsed.valid.length > 50000
  const hasIssues = parsed.invalid.length > 0 || tooMany

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel>
        <div className="space-y-5">
          <ToolField
            htmlFor="sitemap-urls"
            label="Page URLs"
            hint={`One URL per line, same protocol and host · ${parsed.valid.length} valid`}
            error={
              parsed.invalid.length
                ? `${parsed.invalid.length} invalid value${parsed.invalid.length === 1 ? "" : "s"} will be skipped.`
                : undefined
            }
            required
          >
            <Textarea
              id="sitemap-urls"
              value={rawUrls}
              placeholder={exampleUrls}
              onChange={(event) => setRawUrls(event.target.value)}
              className="min-h-64 resize-y border-slate-300 bg-white font-mono text-xs leading-5"
              spellCheck={false}
              aria-describedby={
                parsed.invalid.length ? "sitemap-urls-error" : undefined
              }
            />
          </ToolField>

          {parsed.invalid.length ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800">
              <p className="font-semibold">Skipped values</p>
              <ul className="mt-1 list-inside list-disc">
                {parsed.invalid.slice(0, 3).map((value) => (
                  <li key={value} className="[overflow-wrap:anywhere]">
                    {value}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid gap-5 sm:grid-cols-2">
            <ToolField htmlFor="sitemap-frequency" label="Change frequency">
              <ToolSelect
                id="sitemap-frequency"
                value={changeFrequency}
                onValueChange={(value) =>
                  setChangeFrequency(value as typeof changeFrequency)
                }
                options={[
                  ["omit", "Do not include"],
                  ["always", "Always"],
                  ["hourly", "Hourly"],
                  ["daily", "Daily"],
                  ["weekly", "Weekly"],
                  ["monthly", "Monthly"],
                  ["yearly", "Yearly"],
                  ["never", "Never"],
                ]}
              />
            </ToolField>
            <ToolField
              htmlFor="sitemap-priority"
              label="Priority"
              hint="0.0 to 1.0"
            >
              <Input
                id="sitemap-priority"
                type="number"
                min="0"
                max="1"
                step="0.1"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                className="h-10 border-slate-300 bg-white"
              />
            </ToolField>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label
              htmlFor="sitemap-lastmod-toggle"
              className="flex cursor-pointer items-center justify-between gap-4"
            >
              <span>
                <span className="block text-sm font-semibold text-slate-950">
                  Include last modified date
                </span>
                <span className="block text-xs leading-5 text-slate-500">
                  Only use a date you can keep accurate.
                </span>
              </span>
              <Checkbox
                id="sitemap-lastmod-toggle"
                role="switch"
                checked={includeLastModified}
                onCheckedChange={(checked) =>
                  setIncludeLastModified(checked === true)
                }
              />
            </label>
            {includeLastModified ? (
              <DatePicker
                id="sitemap-lastmod"
                label="Last modified date"
                value={lastModified}
                onValueChange={setLastModified}
                className="mt-3"
              />
            ) : null}
          </div>
        </div>
      </ToolInputPanel>
      {Boolean(rawUrls.trim()) && (
        <div className="space-y-6" aria-live="polite">
          <ToolPanel
            id="sitemap-summary"
            title="Sitemap summary"
            description="The generator removes duplicate URLs and skips unsupported protocols."
            action={
              <ToolStatusBadge tone={hasIssues ? "warning" : "good"}>
                {hasIssues ? "Review warnings" : "Ready to export"}
              </ToolStatusBadge>
            }
          >
            <div className="tool-metrics">
              <ToolMetric
                label="Included URLs"
                value={urls.length.toLocaleString()}
                detail="Unique HTTP or HTTPS pages"
              />
              <ToolMetric
                label="Skipped"
                value={parsed.invalid.length.toLocaleString()}
                detail="Invalid or unsupported values"
              />
              <ToolMetric
                label="Protocol limit"
                value="50,000"
                detail={
                  tooMany ? "Extra URLs were omitted" : "URLs per sitemap"
                }
              />
            </div>
          </ToolPanel>

          <ToolPanel
            id="sitemap-output"
            title="Generated sitemap.xml"
            description="Upload this file, then reference it in robots.txt and submit it in search consoles."
            action={
              <DownloadTextButton
                content={xml}
                filename="sitemap.xml"
                label="Download XML"
                mimeType="application/xml;charset=utf-8"
                disabled={!urls.length}
              />
            }
          >
            <CopyableCode code={xml} label="XML sitemap" />
          </ToolPanel>
        </div>
      )}
    </ToolWorkspaceGrid>
  )
}
