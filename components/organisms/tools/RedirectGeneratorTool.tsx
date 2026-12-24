"use client"

import { Checkbox } from "@/components/atoms/checkbox"
import { useMemo, useState } from "react"

import { Textarea } from "@/components/atoms/textarea"
import { validateRedirectPairs } from "@/lib/tools/redirect-validation"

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
} from "./ToolWorkspaceUi"

type Platform = "apache" | "nginx" | "next" | "vercel"

function parsePairs(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [source, ...destinationParts] = line.split(/\s*(?:,|=>|\t)\s*/)
      return {
        source: source?.trim() ?? "",
        destination: destinationParts.join(",").trim(),
      }
    })
}

export function RedirectGeneratorTool() {
  const [pairs, setPairs] = useState("")
  const [permanent, setPermanent] = useState(true)
  const [platform, setPlatform] = useState<Platform>("next")
  const rows = useMemo(() => parsePairs(pairs), [pairs])
  const { rules, errors } = useMemo(() => validateRedirectPairs(rows), [rows])
  const valid = useMemo(() => (errors.length ? [] : rules), [errors, rules])
  const status = permanent ? 301 : 302
  const platformStatus =
    platform === "next" || platform === "vercel"
      ? permanent
        ? 308
        : 307
      : status
  const output = useMemo(() => {
    if (!valid.length) return ""
    if (platform === "apache")
      return valid
        .map(
          (row) =>
            `RedirectMatch ${status} ^${row.source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$ ${row.destination}`,
        )
        .join("\n")
    if (platform === "nginx")
      return valid
        .map(
          (row) =>
            `location = ${row.source} { return ${status} ${row.destination}; }`,
        )
        .join("\n")
    if (platform === "vercel")
      return JSON.stringify(
        {
          redirects: valid.map((row) => ({
            source: row.source,
            destination: row.destination,
            permanent,
          })),
        },
        null,
        2,
      )
    return `async redirects() {\n  return ${JSON.stringify(
      valid.map((row) => ({
        source: row.source,
        destination: row.destination,
        permanent,
      })),
      null,
      2,
    )
      .replace(/^/gm, "  ")
      .trimStart()}\n}`
  }, [permanent, platform, status, valid])

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel>
        <div className="space-y-5">
          <ToolField
            htmlFor="redirect-pairs"
            label="Source and destination pairs"
            hint={`One pair per line, separated by a comma, tab or => · ${rules.length} parsed`}
            error={
              errors.length
                ? `${errors.length} issue${errors.length === 1 ? "" : "s"} must be fixed before export.`
                : undefined
            }
          >
            <Textarea
              id="redirect-pairs"
              placeholder={
                "/old-page, /new-page\n/legacy, https://example.com/guides"
              }
              value={pairs}
              onChange={(event) => setPairs(event.target.value)}
              className="min-h-72 resize-y border-slate-300 bg-white font-mono text-xs leading-6"
              spellCheck={false}
            />
          </ToolField>
          <div className="grid gap-4 sm:grid-cols-2">
            <ToolField htmlFor="redirect-platform" label="Platform">
              <ToolSelect
                id="redirect-platform"
                value={platform}
                onValueChange={(value) => setPlatform(value as Platform)}
                options={[
                  ["next", "Next.js"],
                  ["vercel", "Vercel"],
                  ["apache", "Apache"],
                  ["nginx", "Nginx"],
                ]}
              />
            </ToolField>
            <label className="flex items-center justify-between self-end rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium">
              <span>
                {platformStatus} {permanent ? "permanent" : "temporary"}
              </span>
              <Checkbox
                checked={permanent}
                onCheckedChange={(checked) => setPermanent(checked === true)}
                className="size-4"
              />
            </label>
          </div>
        </div>
      </ToolInputPanel>
      {Boolean(pairs.trim()) && (
        <div className="space-y-6">
          <ToolPanel
            id="redirect-summary"
            title="Validation summary"
            action={
              <ToolStatusBadge tone={errors.length ? "warning" : "good"}>
                {errors.length ? "Correct map" : "Ready"}
              </ToolStatusBadge>
            }
          >
            <div className="tool-metrics">
              <ToolMetric label="Valid rules" value={valid.length} />
              <ToolMetric label="Issues" value={errors.length} />
              <ToolMetric label="Status" value={platformStatus} />
            </div>
            {errors.length > 0 && (
              <ul
                role="alert"
                className="mt-4 list-inside list-disc text-sm text-red-700"
              >
                {errors.map((error, index) => (
                  <li key={`${index}-${error}`}>{error}</li>
                ))}
              </ul>
            )}
          </ToolPanel>
          <ToolPanel
            id="redirect-output"
            title={`${platform === "next" ? "Next.js configuration snippet" : `${platform[0].toUpperCase()}${platform.slice(1)} configuration`}`}
            action={
              <DownloadTextButton
                content={output}
                filename={
                  platform === "apache"
                    ? ".htaccess"
                    : platform === "nginx"
                      ? "redirects.conf"
                      : platform === "vercel"
                        ? "vercel.json"
                        : "redirects-snippet.txt"
                }
                disabled={!valid.length}
              />
            }
          >
            <CopyableCode
              code={
                output ||
                (errors.length
                  ? "Correct all redirect issues before exporting."
                  : "Add a valid redirect pair.")
              }
              label="Redirect rules"
            />
          </ToolPanel>
        </div>
      )}
    </ToolWorkspaceGrid>
  )
}
