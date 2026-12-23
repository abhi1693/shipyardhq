import { IMAGE_TOOL_SLUGS } from "@/lib/tools/types"
import type {
  FreeToolCategory,
  FreeToolDefinition,
  FreeToolIconName,
} from "@/lib/tools/types"

const tasks = [
  { id: "audit", title: "Audit a website", icon: "audit" },
  { id: "content", title: "Improve page content", icon: "description" },
  { id: "previews", title: "Preview search and social", icon: "share" },
  { id: "images", title: "Prepare launch images", icon: "image" },
  { id: "schema", title: "Create structured data", icon: "schema" },
  { id: "crawling", title: "Manage crawling and URLs", icon: "sitemap" },
  { id: "campaigns", title: "Measure launch traffic", icon: "campaign" },
] as const satisfies readonly {
  id: string
  title: string
  icon: FreeToolIconName
}[]

const categoryTasks: Record<FreeToolCategory, (typeof tasks)[number]["id"]> = {
  "SEO auditing": "audit",
  "Keyword research": "content",
  "Content analysis": "content",
  "On-page SEO": "content",
  "Search appearance": "previews",
  "Structured data": "schema",
  "Technical SEO": "crawling",
  "Marketing utilities": "campaigns",
}

function taskFor(tool: FreeToolDefinition) {
  if (
    IMAGE_TOOL_SLUGS.some((slug) => slug === tool.slug) ||
    tool.slug === "responsive-srcset-generator" ||
    tool.slug === "product-screenshot-alt-text-generator"
  )
    return "images"
  if (tool.slug === "core-web-vitals-checker") return "audit"
  if (tool.slug === "seo-url-slug-generator") return "crawling"
  return categoryTasks[tool.category]
}

export function groupTools(tools: readonly FreeToolDefinition[]) {
  return tasks
    .map((task) => ({
      ...task,
      tools: tools.filter((tool) => taskFor(tool) === task.id),
    }))
    .filter((group) => group.tools.length)
}
