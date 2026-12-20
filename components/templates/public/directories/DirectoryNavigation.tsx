import Link from "next/link"
import { ChevronRight } from "lucide-react"
import {
  directoryCollectionPath,
  DIRECTORIES_PATH,
  guidePath,
} from "@/lib/routes"
import type { CollectionLink } from "@/lib/directories/collections"

export function DirectoryBreadcrumb({
  name,
  category,
}: {
  name: string
  category?: CollectionLink
}) {
  return (
    <nav aria-label="Breadcrumb" className="sd-breadcrumb">
      <Link href={DIRECTORIES_PATH}>Directories</Link>
      <ChevronRight aria-hidden size={14} />
      {category && (
        <>
          <Link href={directoryCollectionPath(category.slug)}>
            {category.label}
          </Link>
          <ChevronRight aria-hidden size={14} />
        </>
      )}
      <span aria-current="page">{name}</span>
    </nav>
  )
}

export function CollectionLinks({
  links,
  label = "More collections",
}: {
  links: CollectionLink[]
  label?: string
}) {
  if (!links.length) return null
  return (
    <nav className="sd-links" aria-label={label}>
      <h2>{label}</h2>
      {links.map(({ slug, label, count }) => (
        <Link key={slug} href={directoryCollectionPath(slug)} prefetch={false}>
          {label} <span>{count}</span>
        </Link>
      ))}
    </nav>
  )
}

export function Resources({ omit }: { omit?: string } = {}) {
  return (
    <nav className="sd-links" aria-label="Founder guides">
      <h2>Founder guides</h2>
      {[
        ["submit-product-to-directories", "Prepare a directory listing"],
        ["startup-backlinks-domain-rating", "Understand backlinks and DR"],
        ["launch-analytics-plan", "Track your launch traffic"],
      ]
        .filter(([slug]) => slug !== omit)
        .map(([slug, label]) => (
          <Link key={slug} href={guidePath(slug)}>
            {label}
          </Link>
        ))}
    </nav>
  )
}
