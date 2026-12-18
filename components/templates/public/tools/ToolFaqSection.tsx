import { Disclosure } from "@/components/atoms/disclosure"
import type { FreeToolFaq } from "@/lib/tools/types"

export function ToolFaqSection({
  items,
  heading = "Frequently asked questions",
}: {
  items: readonly FreeToolFaq[]
  heading?: string
}) {
  if (!items.length) return null
  return (
    <section className="tool-faq" aria-labelledby="tool-faq-heading">
      <h2 id="tool-faq-heading">{heading}</h2>
      {items.map((item) => (
        <Disclosure key={item.question} summary={item.question}>
          <p>{item.answer}</p>
        </Disclosure>
      ))}
    </section>
  )
}
