"use client"

import { Checkbox } from "@/components/atoms/checkbox"
import { useMemo, useState } from "react"
import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { escapeHtmlAttribute, escapeXml } from "@/lib/tools/generators"
import { publicPageUrl } from "@/lib/tools/crawling-validation"

import {
  ToolSelect,
  CopyableCode,
  ToolField,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "./ToolWorkspaceUi"

type Alternate = {
  id: number
  language: string
  region: string
  url: string
  isDefault: boolean
}

const INITIAL: Alternate[] = [
  { id: 1, language: "", region: "", url: "", isDefault: false },
]

export function HreflangGeneratorTool() {
  const [entries, setEntries] = useState(INITIAL)
  const [format, setFormat] = useState<"html" | "header" | "xml">("html")
  const update = (id: number, patch: Partial<Alternate>) =>
    setEntries((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    )
  const parsed = useMemo(() => {
    const valid: { code: string; url: string }[] = []
    const errors: { id: number; message: string }[] = []
    const codes = new Set<string>()
    for (const entry of entries) {
      try {
        const url = publicPageUrl(entry.url)
        const language = entry.isDefault
          ? "x-default"
          : entry.language.trim().toLowerCase()
        if (!entry.isDefault && !/^[a-z]{2,3}$/.test(language))
          throw new Error("Enter a two- or three-letter language code.")
        const region = entry.region.trim().toUpperCase()
        if (region && !/^[A-Z]{2}$/.test(region))
          throw new Error("Enter a two-letter region code.")
        const code = entry.isDefault
          ? language
          : [language, region].filter(Boolean).join("-")
        if (codes.has(code)) throw new Error(`Duplicate locale: ${code}.`)
        if (valid.some((item) => item.url === url.href))
          throw new Error("Each alternate needs a distinct URL.")
        codes.add(code)
        valid.push({ code, url: url.href })
      } catch (error) {
        errors.push({
          id: entry.id,
          message: entry.url.trim()
            ? error instanceof Error
              ? error.message
              : "Invalid alternate."
            : "Enter a URL for this alternate.",
        })
      }
    }
    return { valid, errors }
  }, [entries])
  const validEntries = useMemo(
    () => (parsed.errors.length ? [] : parsed.valid),
    [parsed],
  )
  const output = useMemo(() => {
    if (!validEntries.length) return ""
    if (format === "header")
      return validEntries
        .map(
          (entry) =>
            `<${entry.url}>; rel=\"alternate\"; hreflang=\"${entry.code}\"`,
        )
        .join(",\n")
    if (format === "xml")
      return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
        ...validEntries.flatMap((page) => [
          "  <url>",
          `    <loc>${escapeXml(page.url)}</loc>`,
          ...validEntries.map(
            (entry) =>
              `    <xhtml:link rel="alternate" hreflang="${entry.code}" href="${escapeXml(entry.url)}" />`,
          ),
          "  </url>",
        ]),
        "</urlset>",
      ].join("\n")
    return validEntries
      .map(
        (entry) =>
          `<link rel=\"alternate\" hreflang=\"${entry.code}\" href=\"${escapeHtmlAttribute(entry.url)}\" />`,
      )
      .join("\n")
  }, [format, validEntries])

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setEntries((items) => [
                ...items,
                {
                  id: Date.now(),
                  language: "",
                  region: "",
                  url: "",
                  isDefault: false,
                },
              ])
            }
          >
            <Plus aria-hidden />
            Add
          </Button>
        }
      >
        <div className="space-y-4">
          {entries.map((entry, index) => (
            <div
              key={entry.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold">Alternate {index + 1}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setEntries((items) =>
                      items.filter((item) => item.id !== entry.id),
                    )
                  }
                  aria-label={`Remove alternate ${index + 1}`}
                  disabled={entries.length === 1}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <label className="mb-3 flex items-center gap-2 text-sm">
                <Checkbox
                  checked={entry.isDefault}
                  onCheckedChange={(checked) =>
                    update(entry.id, { isDefault: checked === true })
                  }
                  className="size-4"
                />
                Use as x-default fallback
              </label>
              <div className="grid gap-3 sm:grid-cols-[0.6fr_0.6fr_1.8fr]">
                <Input
                  value={entry.language}
                  onChange={(event) =>
                    update(entry.id, { language: event.target.value })
                  }
                  placeholder="en"
                  aria-label={`Language ${index + 1}`}
                  disabled={entry.isDefault}
                  className="bg-white"
                />
                <Input
                  value={entry.region}
                  onChange={(event) =>
                    update(entry.id, { region: event.target.value })
                  }
                  placeholder="US"
                  aria-label={`Region ${index + 1}`}
                  disabled={entry.isDefault}
                  className="bg-white"
                />
                <Input
                  type="url"
                  value={entry.url}
                  onChange={(event) =>
                    update(entry.id, { url: event.target.value })
                  }
                  placeholder="https://example.com/en/"
                  aria-label={`URL ${index + 1}`}
                  className="bg-white"
                />
              </div>
              {parsed.errors
                .filter((error) => error.id === entry.id)
                .map((error) => (
                  <p
                    key={error.id}
                    role="alert"
                    className="mt-2 text-sm text-red-700"
                  >
                    {error.message}
                  </p>
                ))}
            </div>
          ))}
        </div>
      </ToolInputPanel>
      {Boolean(
        entries.some((entry) => entry.url.trim() || entry.language.trim()) ||
        entries.length > 1,
      ) && (
        <ToolPanel
          id="hreflang-output"
          title="Generated annotations"
          action={
            <ToolStatusBadge tone={parsed.errors.length ? "warning" : "good"}>
              {parsed.errors.length
                ? `${parsed.errors.length} issue${parsed.errors.length === 1 ? "" : "s"}`
                : `${validEntries.length} valid`}
            </ToolStatusBadge>
          }
        >
          <ToolField htmlFor="hreflang-format" label="Implementation format">
            <ToolSelect
              id="hreflang-format"
              className="mb-5"
              value={format}
              onValueChange={(value) => setFormat(value as typeof format)}
              options={[
                ["html", "HTML link tags"],
                ["header", "HTTP Link header"],
                ["xml", "XML sitemap"],
              ]}
            />
          </ToolField>
          {format !== "xml" && (
            <p className="mb-4 text-sm text-slate-700">
              Add this complete set to every alternate page so each page lists
              itself and its peers.
            </p>
          )}
          <CopyableCode
            code={output || "Correct all alternate rows before exporting."}
            label={
              format === "header"
                ? "Link header"
                : format === "xml"
                  ? "XML sitemap"
                  : "HTML tags"
            }
          />
        </ToolPanel>
      )}
    </ToolWorkspaceGrid>
  )
}
