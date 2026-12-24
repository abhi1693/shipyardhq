"use client"

import { SourceToolResult } from "./SourceToolResult"
import { useRef, useState } from "react"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import {
  sourceUtilities,
  usesMultilineSource,
} from "@/lib/tools/source-utilities"
import type { SOURCE_TOOL_SLUGS } from "@/lib/tools/types"
import {
  ToolSelect,
  CopyTextButton,
  DownloadTextButton,
  ToolField,
  ToolInputPanel,
  ToolRetry,
  resultCardSize,
  ToolPanel,
} from "./ToolWorkspaceUi"
import { ToolResultSkeleton } from "./ToolResultSkeleton"

export function LocalSourceTool({
  slug,
}: {
  slug: (typeof SOURCE_TOOL_SLUGS)[number]
}) {
  const tool = sourceUtilities[slug]
  const [source, setSource] = useState(""),
    [option, setOption] = useState(tool.option?.choices[0] ?? "")
  const [result, setResult] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  function reset() {
    setResult("")
    setError("")
  }
  async function run() {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    reset()
    try {
      let input = source,
        second = option,
        sourceUrl = source
      if (tool.documentType) {
        const urls = tool.secondText ? [source, option] : [source]
        const reply = await fetch("/api/tools/seo-audit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ urls, documentType: tool.documentType }),
        })
        const data = await reply.json()
        if (
          !reply.ok ||
          !Array.isArray(data.documents) ||
          data.documents.length !== urls.length
        )
          throw new Error(data.error || "Unable to open the public URL.")
        input = data.documents[0]
        second = data.documents[1] ?? ""
        sourceUrl = data.finalUrls?.[0] ?? source
      }
      setResult(
        await tool.run(
          tool.preserveWhitespace ? input : input.trim(),
          second,
          tool.documentType ? sourceUrl : undefined,
        ),
      )
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Check the input and try again.",
      )
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return (
    <div className="space-y-5">
      <ToolInputPanel>
        <form
          id="source-form"
          onSubmit={(e) => {
            e.preventDefault()
            void run()
          }}
        >
          <fieldset
            disabled={busy}
            className="min-w-0 space-y-4"
            onChange={reset}
          >
            {tool.fields ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {tool.fields.map((label, i) => (
                  <ToolField key={label} htmlFor={`value-${i}`} label={label}>
                    <Input
                      id={`value-${i}`}
                      type="number"
                      min={i ? 1 : 0}
                      step="1"
                      required
                      placeholder={tool.example.split("\n")[i]}
                      value={i ? option : source}
                      onChange={(e) =>
                        i
                          ? setOption(e.target.value)
                          : setSource(e.target.value)
                      }
                    />
                  </ToolField>
                ))}
              </div>
            ) : (
              <ToolField
                htmlFor="source-value"
                label={tool.label}
                hint={
                  tool.documentType === "xml"
                    ? "Checks files up to 2 MB."
                    : undefined
                }
              >
                {usesMultilineSource(slug) ? (
                  <Textarea
                    id="source-value"
                    rows={7}
                    maxLength={2000000}
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder={tool.example}
                    required
                  />
                ) : (
                  <Input
                    id="source-value"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder={tool.example}
                    required
                    inputMode={tool.documentType ? "url" : undefined}
                    autoCapitalize="none"
                    maxLength={tool.documentType ? 2048 : 20000}
                  />
                )}
              </ToolField>
            )}
            {tool.secondText && (
              <ToolField label={tool.secondText.label} htmlFor="second-source">
                <Input
                  inputMode="url"
                  autoCapitalize="none"
                  id="second-source"
                  placeholder={tool.secondText.example}
                  value={option}
                  maxLength={2048}
                  onChange={(e) => setOption(e.target.value)}
                  required
                />
              </ToolField>
            )}
            {tool.option && (
              <ToolField label={tool.option.label} htmlFor="source-mode">
                <ToolSelect
                  id="source-mode"
                  value={option}
                  disabled={busy}
                  onValueChange={(value) => {
                    setOption(value)
                    reset()
                  }}
                  options={tool.option.choices.map((choice) => [
                    choice,
                    choice,
                  ])}
                />
              </ToolField>
            )}
          </fieldset>
          <div className="mt-4">
            <Button
              type="submit"
              aria-busy={busy}
              aria-disabled={busy}
              disabled={
                !(tool.preserveWhitespace && slug !== "markdown-to-html"
                  ? source
                  : source.trim()) ||
                Boolean((tool.secondText || tool.fields) && !option.trim())
              }
            >
              {tool.fields
                ? "Calculate"
                : tool.documentType
                  ? "Check URL"
                  : "Get result"}
            </Button>
          </div>
        </form>
        <span role="status" className="sr-only">
          {busy
            ? "Working on the result."
            : result
              ? `${tool.resultTitle} ready. Tab to copy or download.`
              : ""}
        </span>
        {error && !tool.documentType && (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
      </ToolInputPanel>
      {error && tool.documentType && (
        <ToolRetry form="source-form" layout="source" message={error} />
      )}
      {busy && <ToolResultSkeleton title={tool.resultTitle} />}
      {result && (
        <ToolPanel
          id="source-result"
          title={tool.resultTitle}
          className={resultCardSize.source}
          action={
            <div className="flex gap-2">
              <CopyTextButton text={result} />
              <DownloadTextButton
                content={result}
                filename={tool.download?.filename ?? `${slug}.txt`}
                mimeType={tool.download?.mimeType}
              />
            </div>
          }
        >
          <SourceToolResult slug={slug} result={result} />
        </ToolPanel>
      )}
    </div>
  )
}
