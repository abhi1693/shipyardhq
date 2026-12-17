import Link from "next/link"
import type { ReactNode } from "react"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select"
import { Checkbox } from "@/components/atoms/checkbox"
import { Label } from "@/components/atoms/label"
import { memberProductPath, memberProductSubmissionsPath } from "@/lib/routes"
import type { Dashboard } from "@/lib/submissions/campaigns"

export type Result = { error: string } | { error: null; id: string | null }
export const muted = "text-sm leading-5 text-[#526964]"
export const dateLabel = (date: Date) =>
  date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }) + " UTC"

export function Identity({
  name,
  logo,
  children,
}: {
  name: string
  logo: string | null
  children?: ReactNode
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div
        aria-hidden
        className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border bg-white"
      >
        <ProductLogoImage
          src={logo}
          name={name}
          width={36}
          height={36}
          unoptimized
          className="size-full object-contain"
          fallbackClassName="bg-[#edf5f0] text-xs text-[#245c4c]"
        />
      </div>
      <div className="min-w-0 text-sm font-semibold wrap-anywhere">
        {name}
        {children}
      </div>
    </div>
  )
}

export function SubmissionHeader({
  product,
  title,
  children,
  building = false,
}: {
  product: Dashboard["product"]
  title: string
  children?: ReactNode
  building?: boolean
}) {
  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex flex-wrap items-center gap-2 text-sm text-[#526964]"
      >
        <Link
          className="member-link wrap-anywhere"
          href={memberProductPath(product.slug)}
        >
          {product.name}
        </Link>
        <span aria-hidden>/</span>
        {building ? (
          <Link
            className="member-link"
            href={memberProductSubmissionsPath(product.slug)}
          >
            Directory submissions
          </Link>
        ) : (
          <span>Directory submissions</span>
        )}
      </nav>
      <header className="member-heading">
        <div>
          <h1>{title}</h1>
          {!building && (
            <p className="wrap-anywhere">
              Manage campaigns for {product.name}.
            </p>
          )}
        </div>
        {children}
      </header>
    </>
  )
}

export function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly (readonly [string, string])[]
  value: string
  onChange: (s: string) => void
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="max-w-full bg-white">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([id, name]) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function Check({
  id,
  checked,
  onChange,
  children,
}: {
  id: string
  checked: boolean
  onChange: (value: boolean) => void
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-2">
      <Checkbox
        id={id}
        className="mt-0.5"
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
      />
      <Label className="cursor-pointer leading-5" htmlFor={id}>
        {children}
      </Label>
    </div>
  )
}
