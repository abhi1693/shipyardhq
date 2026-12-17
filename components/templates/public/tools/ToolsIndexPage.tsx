import type { ReactNode } from "react"
import { Image } from "@/components/atoms/image"
import Link from "next/link"

import { FounderLaunchCta } from "./FounderLaunchCta"
import { ToolLink } from "./ToolLink"
import { ToolCard } from "./ToolCard"
import { ToolIcon } from "./ToolIcon"
import {
  DIRECTORIES_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  toolPath,
} from "@/lib/routes"
import { FREE_SEO_TOOLS } from "@/lib/tools/catalog"
import { IMAGE_TOOL_SLUGS } from "@/lib/tools/types"
import type {
  FreeToolCategory,
  FreeToolDefinition,
  FreeToolIconName,
} from "@/lib/tools/types"

export type ToolsIndexPageProps = {
  tools?: readonly FreeToolDefinition[]
  structuredData?: ReactNode
  title?: string
  description?: string
}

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

export function ToolsIndexPage({
  tools = FREE_SEO_TOOLS,
  structuredData,
  title = "Free SEO tools",
  description = "Check a landing page, preview a search result, or build the files your site needs before launch.",
}: ToolsIndexPageProps) {
  const groups = tasks
    .map((task) => ({
      ...task,
      tools: tools.filter((tool) => taskFor(tool) === task.id),
    }))
    .filter((group) => group.tools.length)
  return (
    <div className="tools-surface">
      {structuredData}
      <div className="tools-wrap">
        <header className="tools-intro">
          <div>
            <h1>{title}</h1>
            <p>{description}</p>
            <p>
              <Link className="underline" href={DIRECTORIES_PATH}>
                Find directories for your app
              </Link>
            </p>
            {tools.some((tool) => tool.slug === "seo-audit") && (
              <ToolLink className="tools-button" href={toolPath("seo-audit")}>
                Audit a page
              </ToolLink>
            )}
          </div>
          <picture>
            <source
              type="image/avif"
              srcSet="/tools/covers/analytics-640.avif 640w, /tools/covers/analytics-1024.avif 1024w"
              sizes="(max-width: 650px) 100vw, (max-width: 1536px) 46vw, 44rem"
            />
            <Image
              src="/guides/launch-analytics-plan.webp"
              alt=""
              width={1024}
              height={506}
              loading="eager"
              fetchPriority="high"
              unoptimized
            />
          </picture>
        </header>
        <div className="tools-catalog">
          <nav className="tools-task-nav" aria-label="Tools by task">
            <h2>Browse by task</h2>
            <ul>
              {groups.map((group) => (
                <li key={group.id}>
                  <a href={`#tools-${group.id}`}>
                    <ToolIcon name={group.icon} />
                    {group.title}
                  </a>
                </li>
              ))}
            </ul>
            <Link
              href={MEMBER_PRODUCTS_ADD_PATH}
              prefetch={false}
              className="tools-text-link mt-4 inline-flex"
            >
              Submit your app or tool
            </Link>
          </nav>
          <div className="tools-groups">
            {groups.map((group) => (
              <section key={group.id} aria-labelledby={`tools-${group.id}`}>
                <h2 id={`tools-${group.id}`}>{group.title}</h2>
                <ul className="tools-cards">
                  {group.tools.map((tool) => (
                    <li key={tool.slug}>
                      <ToolCard tool={tool} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <FounderLaunchCta />
          </div>
        </div>
      </div>
    </div>
  )
}
