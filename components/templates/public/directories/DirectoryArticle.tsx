import Link from "next/link"
import ReactMarkdown from "react-markdown"

export function DirectoryArticle({ article }: { article: string }) {
  return (
    <section className="sd-panel sd-editorial">
      <ReactMarkdown
        skipHtml
        allowedElements={["h2", "p", "a", "blockquote", "strong", "em"]}
        components={{
          a: ({ href, children }) =>
            href && /^\/directories\/[a-z0-9-]+$/.test(href) ? (
              <Link href={href} className="sd-text-link" prefetch={false}>
                {children}
              </Link>
            ) : (
              <>{children}</>
            ),
        }}
      >
        {article}
      </ReactMarkdown>
    </section>
  )
}
