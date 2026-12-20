import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type DraftFormSectionProps = {
  id?: string
  title: string
  description?: string
  icon: LucideIcon
  children: ReactNode
  accent?: "primary" | "secondary" | "orange"
  className?: string
  contentClassName?: string
  action?: ReactNode
}

const accentClassNames = {
  primary: "bg-[#e7f2eb] text-[#245c4c]",
  secondary: "bg-[#e7f2eb] text-[#245c4c]",
  orange: "bg-[#fbf1e8] text-[#905525]",
}

export function DraftFormSection({
  id,
  title,
  description,
  icon: Icon,
  children,
  accent = "primary",
  className,
  contentClassName,
  action,
}: DraftFormSectionProps) {
  return (
    <section id={id} className={cn("member-panel scroll-mt-40", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dbe5df] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-lg",
              accentClassNames[accent],
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold leading-5">{title}</h2>
            {description ? (
              <p className="mt-0.5 text-[14px] leading-5 text-[#526964]">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {action}
      </div>
      <div className={cn("p-4", contentClassName)}>{children}</div>
    </section>
  )
}
