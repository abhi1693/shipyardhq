"use client"

import Link, { useLinkStatus } from "next/link"
import { useRouter } from "next/navigation"
import { useTransition, type ComponentProps } from "react"

import { Skeleton } from "@/components/atoms/skeleton"
import { cn } from "@/lib/utils"

// Indicate the requested filter without hiding the previous results or changing
// the layout of a tab, date, or page control.
export function FilterProgress({ top = false }: { top?: boolean }) {
  return (
    <Skeleton
      as="span"
      data-filter-progress=""
      className={cn(
        "pointer-events-none absolute inset-x-0 h-[3px] bg-current dark:bg-current",
        top ? "top-0" : "bottom-0",
      )}
    />
  )
}

function LinkProgress() {
  const { pending } = useLinkStatus()
  return pending ? <FilterProgress /> : null
}

export function FilterLink({
  children,
  className,
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={cn("relative", className)}>
      {children}
      <LinkProgress />
    </Link>
  )
}

type FilterFormProps = Omit<
  ComponentProps<"form">,
  "action" | "method" | "onSubmit"
> & { action: string }

export function FilterForm({
  action,
  children,
  className,
  ...props
}: FilterFormProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <form
      {...props}
      action={action}
      className={cn("relative", className)}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault()
        const params = new URLSearchParams()
        for (const [key, value] of new FormData(event.currentTarget)) {
          if (typeof value === "string") params.append(key, value)
        }
        startTransition(() =>
          router.push(`${action}?${params}`, { scroll: false }),
        )
      }}
    >
      {children}
      {pending && <FilterProgress />}
    </form>
  )
}
