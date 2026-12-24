import { Suspense, type ReactNode } from "react"
import { Check } from "lucide-react"
import Link from "next/link"

import { CarbonAd } from "@/components/molecules/CarbonAd"
import { toolPath } from "@/lib/routes"
import { FREE_TOOLS_PATH, getRelatedFreeTools } from "@/lib/tools/catalog"
import { groupTools } from "@/lib/tools/groups"
import { auditScoring } from "@/lib/tools/seo-audit"
import type { FreeToolDefinition } from "@/lib/tools/types"
import { ToolFaqSection } from "./ToolFaqSection"
import { ToolHarborPreload } from "./ToolHarborPreload"
import { ToolListingPanel } from "./ToolListingPanel"
import { ToolRelatedCards } from "./ToolRelatedCards"
import { ToolWorkspaceSkeleton } from "./ToolWorkspaceSkeleton"

export type ToolPageShellProps = {
  tool: FreeToolDefinition
  children: ReactNode
}

export function ToolPageShell({ tool, children }: ToolPageShellProps) {
  const isAudit =
    tool.slug === "seo-audit" ||
    tool.slug === "bulk-seo-audit" ||
    tool.slug === "seo-comparison"
  const features = tool.features.filter(
    (feature) => feature !== tool.resultLabel,
  )
  const toolGroup = groupTools([tool])[0]
  const isLaunchImageTool = toolGroup?.id === "images"

  return (
    <div
      className={`tools-surface tool-page${isLaunchImageTool ? " tool-page--launch-images" : ""}`}
    >
      <ToolHarborPreload />
      <header className="tools-intro tool-intro">
        <nav className="tool-trail" aria-label="Breadcrumb">
          <Link href={FREE_TOOLS_PATH} prefetch={false}>
            Free tools
          </Link>
          <span aria-hidden>/</span>
          <span>
            {toolGroup?.id === "crawling" ? toolGroup.title : tool.category}
          </span>
        </nav>
        <h1>{tool.name}</h1>
        <p>{tool.description}</p>
      </header>
      <div className="tool-detail-layout tools-wrap tool-detail">
        <div className="tool-main">
          <Suspense
            key={tool.slug}
            fallback={<ToolWorkspaceSkeleton slug={tool.slug} />}
          >
            <section id="tool" aria-labelledby="tool-workspace-heading">
              <h2 id="tool-workspace-heading" className="sr-only">
                {tool.shortName}
              </h2>
              {children}
            </section>
          </Suspense>
          {tool.guide.length > 0 && (
            <section
              className="tool-notes"
              aria-labelledby="tool-guide-heading"
            >
              <h2 id="tool-guide-heading">
                {isAudit ? "After your scan" : "Using the results"}
              </h2>
              <div>
                {tool.guide.map(({ title, body }) => (
                  <article key={title}>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
          {isAudit && (
            <section className="audit-scoring">
              <h2>How scoring works</h2>
              <p>{auditScoring}</p>
            </section>
          )}
          <ToolFaqSection items={tool.faqs} />
        </div>
        <aside className="tool-sidebar">
          <section
            className="tool-output-info"
            aria-labelledby="tool-output-title"
          >
            <h2 id="tool-output-title">{tool.resultLabel}</h2>
            <ul>
              {features.map((feature) => (
                <li key={feature}>
                  <Check aria-hidden />
                  {feature}
                </li>
              ))}
            </ul>
          </section>
          <ToolRelatedCards tools={getRelatedFreeTools(tool, 3)} />
          <CarbonAd pathname={toolPath(tool.slug)} deferUntilVisible />
        </aside>
      </div>
      <div className="tools-wrap tool-detail tool-listing">
        <ToolListingPanel />
      </div>
    </div>
  )
}
