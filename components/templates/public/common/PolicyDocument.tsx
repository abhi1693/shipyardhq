import type { ComponentProps, ReactNode } from "react"
import { PageContents } from "@/components/molecules/PageContents"

type PolicyDocumentProps = {
  title: string
  summary: string
  byline: ReactNode
  aside: ReactNode
  contents: ComponentProps<typeof PageContents>
  className?: string
  children: ReactNode
}

export function PolicyDocument({
  title,
  summary,
  byline,
  aside,
  contents,
  className = "",
  children,
}: PolicyDocumentProps) {
  return (
    <article className={`policy-document ${className}`.trim()}>
      <div className="policy-wrap">
        <header className="policy-masthead">
          <div>
            <h1>{title}</h1>
            <p>{summary}</p>
            <div className="policy-byline">{byline}</div>
          </div>
          {aside}
        </header>
        <div className="policy-layout">
          <PageContents {...contents} />
          <div className="policy-body">{children}</div>
        </div>
      </div>
    </article>
  )
}
