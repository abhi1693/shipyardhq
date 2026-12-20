import type { ComponentProps, ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import "./disclosure.css"

type DisclosureProps = ComponentProps<"details"> & {
  summary: ReactNode
  summaryClassName?: string
  showIndicator?: boolean
}

// Keep the closed content in the HTML and the toggle usable before hydration.
export function Disclosure({
  summary,
  summaryClassName,
  showIndicator = true,
  children,
  ...props
}: DisclosureProps) {
  return (
    <details data-slot="disclosure" {...props}>
      <summary className={summaryClassName}>
        {summary}
        {showIndicator && (
          <ChevronDown className="disclosure-chevron" size={16} aria-hidden />
        )}
      </summary>
      {children}
    </details>
  )
}
