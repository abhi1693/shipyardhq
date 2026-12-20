import { Suspense, type ReactNode } from "react"
import Link from "next/link"
import { Check } from "lucide-react"

import { CarbonAd } from "@/components/molecules/CarbonAd"
import { toolPath } from "@/lib/routes"
import { FounderLaunchCta } from "@/components/templates/public/tools/FounderLaunchCta"
import { ToolFaqSection } from "@/components/templates/public/tools/ToolFaqSection"
import { ToolIcon } from "@/components/templates/public/tools/ToolIcon"
import { ToolRelatedCards } from "@/components/templates/public/tools/ToolRelatedCards"
import { ToolWorkspaceSkeleton } from "./ToolWorkspaceSkeleton"
import { FREE_TOOLS_PATH, getRelatedFreeTools } from "@/lib/tools/catalog"
import type { FreeToolDefinition } from "@/lib/tools/types"

export type ToolPageShellProps = {
  tool: FreeToolDefinition
  children: ReactNode
  structuredData?: ReactNode
  relatedTools?: readonly FreeToolDefinition[]
  educationContent?: ReactNode
  faqContent?: ReactNode
}

function DefaultEducation({ tool }: { tool: FreeToolDefinition }) {
  if (!tool.guide.length) return null

  return (
    <section className="tool-notes" aria-labelledby="tool-guide-heading">
      <h2 id="tool-guide-heading">Using the results</h2>
      <div>
        {tool.guide.map((section) => (
          <article key={section.title}>
            <h3>{section.title}</h3>
            <p>{section.body}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export function ToolPageShell({
  tool,
  children,
  structuredData,
  relatedTools,
  educationContent,
  faqContent,
}: ToolPageShellProps) {
  const resolvedRelatedTools = relatedTools ?? getRelatedFreeTools(tool, 3)
  const resolvedEducation =
    educationContent === undefined ? (
      <DefaultEducation tool={tool} />
    ) : (
      educationContent
    )
  const resolvedFaq =
    faqContent === undefined ? <ToolFaqSection items={tool.faqs} /> : faqContent

  return (
    <div className="tools-surface">
      {structuredData}
      <div className="tools-wrap tool-detail">
        <header className="tool-intro">
          <nav className="tool-trail" aria-label="Breadcrumb">
            <Link href={FREE_TOOLS_PATH} prefetch={false}>
              Free tools
            </Link>
            <span aria-hidden>/</span>
            <span>{tool.category}</span>
          </nav>
          <h1>{tool.name}</h1>
          <p>{tool.description}</p>
        </header>
        <div className="tool-detail-layout">
          {/* The position of every link below the form depends on its height.
              Reveal them together so a late form can't move a link under a pointer. */}
          <Suspense
            key={tool.slug}
            fallback={<ToolWorkspaceSkeleton slug={tool.slug} />}
          >
            <div className="tool-main">
              <section id="tool" aria-labelledby="tool-workspace-heading">
                <h2 id="tool-workspace-heading" className="sr-only">
                  {tool.shortName}
                </h2>
                {children}
              </section>
              <FounderLaunchCta />
              {resolvedEducation}
              {resolvedFaq}
            </div>
          </Suspense>
          <aside className="tool-sidebar">
            <section
              className="tool-output-info"
              aria-labelledby="tool-output-title"
            >
              <span className="tool-icon">
                <ToolIcon name={tool.icon} />
              </span>
              <h2 id="tool-output-title">What you get</h2>
              <p>{tool.resultLabel}</p>
              <ul>
                {tool.features.map((feature) => (
                  <li key={feature}>
                    <Check aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
            <ToolRelatedCards tools={resolvedRelatedTools} />
            <CarbonAd pathname={toolPath(tool.slug)} />
          </aside>
        </div>
      </div>
    </div>
  )
}
