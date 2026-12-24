"use client"

import { useMemo, useState } from "react"
import { AlertTriangle } from "lucide-react"

import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import {
  disavowLimitError,
  parseDisavowEntries,
} from "@/lib/tools/crawling-validation"

import {
  CopyableCode,
  DownloadTextButton,
  ToolField,
  ToolMetric,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "./ToolWorkspaceUi"

export function DisavowFileGeneratorTool() {
  const [entries, setEntries] = useState("")
  const [site, setSite] = useState("")
  const parsed = useMemo(() => parseDisavowEntries(entries), [entries])
  const domains = parsed.valid.filter((item) =>
    item.startsWith("domain:"),
  ).length
  const urls = parsed.valid.filter((item) => /^https?:/.test(item)).length
  const output =
    [
      `# Disavow file for ${site.trim() || "your site"}`,
      "# Generated with Shipyard — review every entry before submission",
      ...parsed.valid,
    ].join("\n") + "\n"
  const limitError = disavowLimitError(output)
  const canExport =
    parsed.valid.some((item) => !item.startsWith("#")) &&
    !parsed.invalid.length &&
    !limitError

  return (
    <div className="space-y-6">
      <div
        className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-5 text-red-950"
        role="alert"
      >
        <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
        <div>
          <p className="font-semibold">Advanced, high-risk action</p>
          <p className="mt-1 text-sm leading-6">
            Most sites should not use a disavow file. Incorrectly disavowing
            legitimate links can damage search performance. Investigate and
            request removals first, and get an experienced review before
            submitting anything.
          </p>
        </div>
      </div>
      <ToolWorkspaceGrid>
        <ToolInputPanel>
          <div className="space-y-5">
            <ToolField
              htmlFor="disavow-site"
              label="Your site"
              hint="Used only in the comment header"
            >
              <Input
                id="disavow-site"
                placeholder="example.com"
                value={site}
                onChange={(event) => setSite(event.target.value)}
                className="h-10 border-slate-300 bg-white"
              />
            </ToolField>
            <ToolField
              htmlFor="disavow-entries"
              label="Domain or URL entries"
              hint="One URL or domain:example.com per line"
              error={
                parsed.invalid.length
                  ? `${parsed.invalid.length} invalid entr${parsed.invalid.length === 1 ? "y" : "ies"}. Correct them before exporting; domain rules cannot include paths.`
                  : undefined
              }
            >
              <Textarea
                id="disavow-entries"
                placeholder={
                  "domain:spam-example.com\nhttps://bad-links.example/page.html"
                }
                value={entries}
                onChange={(event) => setEntries(event.target.value)}
                className="min-h-72 resize-y border-slate-300 bg-white font-mono text-xs leading-6"
                spellCheck={false}
              />
            </ToolField>
          </div>
        </ToolInputPanel>
        <div className="space-y-6">
          <ToolPanel
            id="disavow-summary"
            title="File summary"
            action={
              <ToolStatusBadge
                tone={parsed.invalid.length ? "warning" : "danger"}
              >
                {parsed.invalid.length
                  ? "Review invalid entries"
                  : "Manual review required"}
              </ToolStatusBadge>
            }
          >
            <div className="tool-metrics">
              <ToolMetric label="Domains" value={domains} />
              <ToolMetric label="URLs" value={urls} />
              <ToolMetric label="Invalid" value={parsed.invalid.length} />
            </div>
          </ToolPanel>
          <ToolPanel
            id="disavow-output"
            title="Generated disavow.txt"
            action={
              <DownloadTextButton
                content={output}
                filename="disavow.txt"
                disabled={!canExport}
              />
            }
          >
            {limitError && (
              <p role="alert" className="mb-3 text-sm text-red-700">
                {limitError}
              </p>
            )}
            <CopyableCode
              code={
                canExport
                  ? output
                  : "Correct all entries and limits before exporting."
              }
              label="disavow.txt"
            />
          </ToolPanel>
        </div>
      </ToolWorkspaceGrid>
    </div>
  )
}
