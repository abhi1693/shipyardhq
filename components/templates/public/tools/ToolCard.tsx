import { ToolLink } from "./ToolLink"
import { ToolIcon } from "./ToolIcon"
import { toolPath } from "@/lib/routes"
import type { FreeToolDefinition } from "@/lib/tools/types"

export function ToolCard({
  tool,
}: {
  tool: Pick<FreeToolDefinition, "slug" | "name" | "description" | "icon">
}) {
  return (
    <ToolLink href={toolPath(tool.slug)} className="tool-card">
      <span className="tool-icon">
        <ToolIcon name={tool.icon} />
      </span>
      <h3>{tool.name}</h3>
      <p>{tool.description}</p>
    </ToolLink>
  )
}
