"use client"

import { Disclosure } from "@/components/atoms/disclosure"
import { useState } from "react"
import { Button } from "@/components/atoms/button"
import type { SourceSlug } from "@/lib/tools/source-utilities"
import { CopyableCode } from "./ToolWorkspaceUi"

const codeLabels: Partial<Record<SourceSlug, string>> = {
  "markdown-table-of-contents": "Markdown",
  "canonical-tag-generator": "HTML",
  "markdown-to-html": "HTML",
  "html-entity-converter": "Text",
  "responsive-srcset-generator": "HTML",
}
const fieldSeparators: Partial<Record<SourceSlug, string>> = {
  "social-meta-inspector": " = ",
  "link-extractor": " · ",
  "markdown-link-extractor": " · ",
  "image-alt-text-checker": " · ",
  "hreflang-checker": " · ",
}

export function SourceToolResult({
  slug,
  result,
}: {
  slug: SourceSlug
  result: string
}) {
  const [limit, setLimit] = useState(12)
  const codeLabel = codeLabels[slug]
  if (codeLabel)
    return <CopyableCode code={result} label={codeLabel} showHeader={false} />
  if (
    slug === "organic-ctr-calculator" ||
    slug === "landing-page-conversion-rate"
  ) {
    const [rate, counts] = result.split("\n")
    return (
      <>
        <p className="tool-readout">{rate.split(" ")[0]}</p>
        <p>
          {counts}{" "}
          {slug === "organic-ctr-calculator"
            ? "impressions led to a click."
            : "visits converted."}
        </p>
      </>
    )
  }
  if (slug === "url-component-encoder")
    return <p className="tool-text-result">{result}</p>

  const lines = result.split("\n").filter((line) => line.trim())
  const visible = lines.slice(0, limit)
  const separator = fieldSeparators[slug]
  return (
    <>
      {slug === "html-to-text" ? (
        <p className="tool-text-result">{visible.join("\n\n")}</p>
      ) : (
        <ul className="tool-result-list">
          {visible.map((line, index) => {
            const split = separator ? line.indexOf(separator) : -1
            if (separator && split >= 0) {
              const first = line.slice(0, split),
                rest = line.slice(split + separator.length)
              const labelLast =
                slug === "link-extractor" || slug === "image-alt-text-checker"
              const value = labelLast ? first : rest
              const altStatus =
                slug === "image-alt-text-checker"
                  ? rest === "Missing alt"
                    ? "missing"
                    : rest === "Empty alt (review context)"
                      ? "review"
                      : undefined
                  : undefined
              return (
                <li key={index}>
                  <strong data-alt-status={altStatus}>
                    {labelLast ? rest : first}
                  </strong>
                  {labelLast && value.length > 96 ? (
                    <Disclosure
                      className="tool-url-detail"
                      summary="Show full address"
                    >
                      {value}
                    </Disclosure>
                  ) : (
                    value
                  )}
                </li>
              )
            }
            return <li key={index}>{line}</li>
          })}
        </ul>
      )}
      {limit < lines.length && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setLimit(limit + 25)}
        >
          Show {Math.min(25, lines.length - limit)} more ({lines.length - limit}{" "}
          remaining)
        </Button>
      )}
    </>
  )
}
