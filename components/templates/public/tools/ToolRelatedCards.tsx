import { ToolLink } from "./ToolLink"
import { ToolIcon } from "./ToolIcon"
import { toolPath } from "@/lib/routes"
import type { FreeToolDefinition } from "@/lib/tools/types"

export function ToolRelatedCards({
  tools,
}: {
  tools: readonly FreeToolDefinition[]
}) {
  if (!tools.length) return null
  return (
    <nav className="tool-related" aria-labelledby="related-tools-heading">
      <h2 id="related-tools-heading">Related tools</h2>
      <ul>
        {tools.map((tool) => (
          <li key={tool.slug}>
            <ToolLink href={toolPath(tool.slug)}>
              <ToolIcon name={tool.icon} />
              {tool.shortName}
            </ToolLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
