"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"

export function ToolLink({
  href,
  className,
  children,
}: {
  href: string
  className?: string
  children: ReactNode
}) {
  const [prefetch, setPrefetch] = useState(false)
  const prepareTool = () => setPrefetch(true)

  return (
    <Link
      href={href}
      className={className}
      prefetch={prefetch}
      onMouseEnter={prepareTool}
      onFocus={prepareTool}
      onTouchStart={prepareTool}
    >
      {children}
    </Link>
  )
}
