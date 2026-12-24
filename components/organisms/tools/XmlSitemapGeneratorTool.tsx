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
  >("omit")
  const [priority, setPriority] = useState("")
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
  const tooLarge = new TextEncoder().encode(xml).byteLength > 50_000_000
  const invalidPriority =
    priority !== "" &&
    (!Number.isFinite(Number(priority)) ||
      Number(priority) < 0 ||
      Number(priority) > 1)
  const hasIssues =
    parsed.invalid.length > 0 || tooMany || tooLarge || invalidPriority
  const canExport = urls.length > 0 && !hasIssues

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
                ? `${parsed.invalid.length} invalid value${parsed.invalid.length === 1 ? "" : "s"} must be corrected before export.`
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
              <ul className="mt-1 max-h-40 list-inside list-disc overflow-auto">
                {parsed.invalid.map((value, index) => (
                  <li
                    key={`${index}-${value}`}
                    className="[overflow-wrap:anywhere]"
                  >
                    {value}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {tooMany && (
            <p role="alert" className="text-sm text-red-700">
              A sitemap can contain at most 50,000 URLs. Reduce the list before
              exporting.
            </p>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <ToolField
              htmlFor="sitemap-frequency"
              label="Change frequency"
              hint="Google ignores this hint"
            >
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
              hint="0.0 to 1.0 · Google ignores this hint"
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
            description="Duplicates are removed; unsupported protocols must be corrected before export."
            action={
              <ToolStatusBadge tone={hasIssues ? "warning" : "good"}>
                {hasIssues ? "Correct issues" : "Ready to export"}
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
                label="Invalid"
                value={parsed.invalid.length.toLocaleString()}
                detail="Correct before export"
              />
              <ToolMetric
                label="Protocol limit"
                value="50,000"
                detail={tooMany ? "Reduce the URL list" : "URLs per sitemap"}
              />
            </div>
          </ToolPanel>

          <ToolPanel
            id="sitemap-output"
            title="Generated sitemap.xml"
            description="Review this generated XML before publishing. URL input and protocol limits are checked; live page status and indexability are not."
            action={
              <DownloadTextButton
                content={xml}
                filename="sitemap.xml"
                label="Download XML"
                mimeType="application/xml;charset=utf-8"
                disabled={!canExport}
              />
            }
          >
            {tooLarge && (
              <p role="alert" className="mb-3 text-sm text-red-700">
                The XML exceeds the 50 MB uncompressed sitemap limit.
              </p>
            )}
            {invalidPriority && (
              <p role="alert" className="mb-3 text-sm text-red-700">
                Priority must be between 0 and 1.
              </p>
            )}
            <CopyableCode
              code={
                canExport
                  ? xml
                  : "Correct all URL and size issues before exporting."
              }
              label="XML sitemap"
            />
          </ToolPanel>
        </div>
      )}
    </ToolWorkspaceGrid>
  )
}
