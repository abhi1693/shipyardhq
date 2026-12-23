import { notFound } from "next/navigation"
import type { ReactNode } from "react"

import { ToolPageShell } from "@/components/templates/public/tools/ToolPageShell"
import { getFreeTool } from "@/lib/tools/catalog"

export default async function ToolLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const tool = getFreeTool(slug)
  if (!tool) notFound()

  return <ToolPageShell tool={tool}>{children}</ToolPageShell>
}
