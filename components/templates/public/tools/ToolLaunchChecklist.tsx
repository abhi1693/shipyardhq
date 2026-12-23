import Link from "next/link"
import { GuideCover } from "@/components/atoms/guide-cover"
import { getGuide } from "@/lib/guides/catalog"
import { guidePath, GUIDES_PATH, toolPath } from "@/lib/routes"
import type { FreeToolDefinition, FreeToolSlug } from "@/lib/tools/types"
import { ToolLink } from "./ToolLink"

const steps = [
  {
    title: "Make your launch page public",
    text: "Open the page in a private window. If it loads without a login, add its URL to your sitemap.",
    tool: "xml-sitemap-generator",
    guide: "new-website-search-indexing",
  },
  {
    title: "Preview the link you’ll share",
    text: "Check the title and image together. If the image gets cropped, keep your product name and main message near the center.",
    tool: "open-graph-social-preview-generator",
    guide: "submit-product-to-directories",
  },
  {
    title: "Track each launch channel",
    text: "Use a different source tag for each directory or newsletter. Keep one campaign name so you can compare signups.",
    tool: "utm-builder",
    guide: "launch-analytics-plan",
  },
] as const satisfies readonly {
  title: string
  text: string
  tool: FreeToolSlug
  guide: string
}[]

export function getLaunchSteps(tools: readonly FreeToolDefinition[]) {
  return steps.flatMap((step) => {
    const tool = tools.find((item) => item.slug === step.tool)
    return tool ? [{ ...step, tool, guide: getGuide(step.guide) }] : []
  })
}

export function ToolLaunchChecklist({
  entries,
}: {
  entries: ReturnType<typeof getLaunchSteps>
}) {
  if (!entries.length) return null

  return (
    <section
      id="launch-checklist"
      className="tools-checklist"
      aria-labelledby="launch-checklist-title"
    >
      <div>
        <h2 id="launch-checklist-title">Launch checklist</h2>
        <ol>
          {entries.map(({ title, text, tool }) => (
            <li key={tool.slug}>
              <h3>{title}</h3>
              <p>{text}</p>
              <ToolLink className="tools-text-link" href={toolPath(tool.slug)}>
                {tool.shortName}
              </ToolLink>
            </li>
          ))}
        </ol>
      </div>
      <div className="tools-reading">
        <h2>Guides for your launch</h2>
        {/* Guide ads require a separate document. Preserve the browser’s Back position. */}
        {entries.map(
          ({ guide }) =>
            guide && (
              <a
                key={guide.slug}
                href={guidePath(guide.slug)}
                className="tools-reading-link"
              >
                {guide.cover && (
                  <GuideCover
                    src={guide.cover}
                    sizes="(max-width: 650px) 26vw, 132px"
                  />
                )}
                <span>
                  {guide.title}
                  <small>{guide.readingMinutes} min read</small>
                </span>
              </a>
            ),
        )}
        <Link className="tools-text-link" prefetch={false} href={GUIDES_PATH}>
          All founder guides
        </Link>
      </div>
    </section>
  )
}
