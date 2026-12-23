"use client"

import { useState } from "react"

import { Input } from "@/components/atoms/input"
import { buildKeywordClusters } from "@/lib/tools/startup-keywords"

import {
  CopyTextButton,
  DownloadTextButton,
  ToolEmptyState,
  ToolField,
  ToolMetric,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "./ToolWorkspaceUi"

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}

export function StartupKeywordGeneratorTool() {
  const [productName, setProductName] = useState("")
  const [offering, setOffering] = useState("")
  const [audience, setAudience] = useState("")
  const [outcome, setOutcome] = useState("")
  const [competitor, setCompetitor] = useState("")

  const clusters = buildKeywordClusters({
    productName,
    offering,
    audience,
    outcome,
    competitor,
  })
  const allKeywords = clusters.flatMap((cluster) => cluster.keywords)
  const textExport = clusters
    .map(
      (cluster) =>
        `${cluster.name}\n${cluster.keywords.map((keyword) => `- ${keyword}`).join("\n")}`,
    )
    .join("\n\n")
  const csvExport = [
    "cluster,intent,keyword",
    ...clusters.flatMap((cluster) =>
      cluster.keywords.map((keyword) =>
        [cluster.name, cluster.intent, keyword].map(csvCell).join(","),
      ),
    ),
  ].join("\n")

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel>
        <div className="space-y-5">
          <ToolField
            htmlFor="keyword-product"
            label="Product name"
            hint="Adds branded ideas"
          >
            <Input
              id="keyword-product"
              value={productName}
              onChange={(event) => setProductName(event.target.value)}
              placeholder="Shipyard"
              maxLength={80}
            />
          </ToolField>

          <ToolField
            htmlFor="keyword-offering"
            label="Product category"
            hint="2–5 words works best"
            required
            error={
              Boolean(offering) && !offering.trim()
                ? "Add the category people would search for."
                : undefined
            }
          >
            <Input
              id="keyword-offering"
              value={offering}
              onChange={(event) => setOffering(event.target.value)}
              placeholder="product launch platform"
              aria-invalid={Boolean(offering) && !offering.trim()}
              aria-describedby={
                Boolean(offering) && !offering.trim()
                  ? "keyword-offering-error"
                  : undefined
              }
              maxLength={100}
            />
          </ToolField>

          <ToolField
            htmlFor="keyword-audience"
            label="Target audience"
            required
            error={
              Boolean(audience) && !audience.trim()
                ? "Add the people your product is designed for."
                : undefined
            }
          >
            <Input
              id="keyword-audience"
              value={audience}
              onChange={(event) => setAudience(event.target.value)}
              placeholder="startup founders"
              aria-invalid={Boolean(audience) && !audience.trim()}
              aria-describedby={
                Boolean(audience) && !audience.trim()
                  ? "keyword-audience-error"
                  : undefined
              }
              maxLength={100}
            />
          </ToolField>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
            <p className="text-slate-700">
              {clusters.length
                ? `${allKeywords.length} ideas in ${clusters.length} clusters ready.`
                : "Add a category and audience to see keyword ideas."}
            </p>
            <span role="status" className="sr-only">
              {clusters.length
                ? `${allKeywords.length} keyword ideas ready in ${clusters.length} clusters.`
                : ""}
            </span>
            {clusters.length > 0 && (
              <a href="#keyword-results-heading" className="tools-text-link">
                View keyword ideas
              </a>
            )}
          </div>

          <ToolField
            htmlFor="keyword-outcome"
            label="Main outcome"
            hint="Adds problem ideas; start with a verb"
          >
            <Input
              id="keyword-outcome"
              value={outcome}
              onChange={(event) => setOutcome(event.target.value)}
              placeholder="launch a product and reach early users"
              maxLength={140}
            />
          </ToolField>

          <ToolField
            htmlFor="keyword-competitor"
            label="Known alternative"
            hint="Adds named comparisons"
          >
            <Input
              id="keyword-competitor"
              value={competitor}
              onChange={(event) => setCompetitor(event.target.value)}
              placeholder="Product Hunt"
              maxLength={80}
            />
          </ToolField>

          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-pretty text-xs leading-5 text-blue-900">
            These are idea patterns, not measured keyword volumes. Validate
            promising phrases with Search Console or your preferred keyword data
            source.
          </div>
        </div>
      </ToolInputPanel>
      {Boolean(offering.trim() && audience.trim()) && (
        <ToolPanel
          id="keyword-results"
          title="Keyword clusters"
          description="Choose phrases that closely match your page and searcher intent; avoid forcing every phrase into one page."
          action={
            <div className="flex flex-wrap justify-end gap-2">
              <CopyTextButton
                text={textExport}
                label="Copy all"
                disabled={!allKeywords.length}
              />
              <DownloadTextButton
                content={csvExport}
                filename="startup-keywords.csv"
                label="CSV"
                mimeType="text/csv;charset=utf-8"
                disabled={!allKeywords.length}
              />
            </div>
          }
        >
          {!clusters.length ? (
            <ToolEmptyState
              title="Add a category and audience"
              description="Those two fields are enough to build your first set of keyword ideas."
            />
          ) : (
            <div className="space-y-5">
              <div className="tool-metrics">
                <ToolMetric label="Ideas" value={allKeywords.length} />
                <ToolMetric label="Intent clusters" value={clusters.length} />
              </div>

              {clusters.map((cluster) => (
                <section
                  key={cluster.name}
                  aria-labelledby={`cluster-${cluster.name.replace(/ /g, "-").toLowerCase()}`}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3
                        id={`cluster-${cluster.name.replace(/ /g, "-").toLowerCase()}`}
                        className="text-sm font-semibold text-slate-950"
                      >
                        {cluster.name}
                      </h3>
                      <p className="mt-1 text-pretty text-xs leading-4 text-slate-500">
                        {cluster.intent}
                      </p>
                    </div>
                    <CopyTextButton
                      text={cluster.keywords.join("\n")}
                      label="Copy"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {cluster.keywords.map((keyword) => (
                      <ToolStatusBadge key={keyword}>{keyword}</ToolStatusBadge>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </ToolPanel>
      )}
    </ToolWorkspaceGrid>
  )
}
