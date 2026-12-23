import Link from "next/link"
import type { ReactNode } from "react"
import { PromotedListing } from "@/components/organisms/PromotedListing"
import { groupTools } from "@/lib/tools/groups"
import type { FreeToolDefinition } from "@/lib/tools/types"
import { toolPath } from "@/lib/routes"
import { ToolLaunchChecklist, getLaunchSteps } from "./ToolLaunchChecklist"
import { ToolListingPanel } from "./ToolListingPanel"
import { ToolLink } from "./ToolLink"
import { ToolDirectory } from "./ToolDirectory"
import { directorySummaries } from "@/lib/tools/directory"
import { FREE_SEO_TOOLS } from "@/lib/tools/catalog"

export type ToolsIndexPageProps = {
  tools?: readonly FreeToolDefinition[]
  structuredData?: ReactNode
  title?: string
  description?: string
}

export function ToolsIndexPage({
  tools = FREE_SEO_TOOLS,
  structuredData,
  title = "Free SEO tools",
  description = tools.length
    ? `Use ${tools.length} ${tools.length === 1 ? "tool" : "tools"} to audit your site, preview links and track your launch.`
    : "No tools are available right now.",
}: ToolsIndexPageProps) {
  const groups = groupTools(tools)
  const entries = getLaunchSteps(tools)
  return (
    <div className="tools-surface">
      <link
        rel="preload"
        as="image"
        href="/images/shipyard-harbor-small.webp"
        media="(max-width: 879px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/images/shipyard-harbor.webp"
        media="(width > 879px)"
        fetchPriority="high"
      />
      {structuredData}
      <header className="tools-intro">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <div className="tools-intro-actions">
          {tools.some((tool) => tool.slug === "seo-audit") && (
            <ToolLink className="tools-button" href={toolPath("seo-audit")}>
              Audit a page
            </ToolLink>
          )}
          {entries.length > 0 && (
            <Link
              prefetch={false}
              className="tools-text-link"
              href="#launch-checklist"
            >
              Launch checklist
            </Link>
          )}
        </div>
      </header>
      <div className="tools-wrap">
        {groups.length > 0 && (
          <ToolDirectory
            groups={groups.map(({ id, title, icon, tools }) => ({
              id,
              title,
              icon,
              tools: tools.map(({ slug, name, icon }) => ({
                slug,
                name,
                icon,
                description: directorySummaries[slug],
              })),
            }))}
            promotion={<PromotedListing asListItem guideCard={false} />}
          />
        )}
        <ToolLaunchChecklist entries={entries} />
        <ToolListingPanel />
      </div>
    </div>
  )
}
