import Link from "next/link"
import { Button } from "@/components/atoms/button"
import { Globe2 } from "lucide-react"
import { Image } from "@/components/atoms/image"
import { directoryPath } from "@/lib/routes"
import {
  formatDate,
  isoDate,
  submissionLabel,
  type Summary,
} from "@/lib/directories/catalog"

export function Attribution() {
  return (
    <span>
      Domain Rating by{" "}
      <a href="https://ahrefs.com/" className="sd-text-link">
        Ahrefs
      </a>
    </span>
  )
}

export function DirectoryLogo({
  item,
}: {
  item: Pick<Summary, "name" | "logo">
}) {
  const fallback = <Globe2 size={24} aria-hidden />
  return (
    <span aria-hidden className="sd-logo">
      {item.logo ? (
        <Image
          src={item.logo}
          unoptimized
          alt=""
          width={128}
          height={128}
          fallback={fallback}
        />
      ) : (
        fallback
      )}
    </span>
  )
}

// Our own submission form must stay in the current deployment and signed-in session.
export function SubmissionLink({
  url,
  children,
  className,
  label,
  ...props
}: React.ComponentProps<"a"> & {
  url: string
  children: React.ReactNode
  className?: string
  label: string
}) {
  const dest = new URL(url)
  if (
    dest.origin === "https://shipyardhq.dev" &&
    !dest.pathname.startsWith("//")
  ) {
    return (
      <Link
        {...props}
        prefetch={false}
        className={className}
        href={dest.pathname + dest.search + dest.hash}
        aria-label={label}
      >
        {children}
      </Link>
    )
  }
  return (
    <a
      {...props}
      className={className}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label + " (opens in new tab)"}
    >
      {children}
    </a>
  )
}

export function Destination({
  item,
  full = false,
}: {
  item: Pick<Summary, "name" | "method" | "submissionUrl" | "instructionsOnly">
  full?: boolean
}) {
  const label = submissionLabel(item)
  const action = label + (label === "Submit" ? " to " : " for ") + item.name
  const short = item.instructionsOnly
    ? "Instructions"
    : item.method === "repository"
      ? "Request"
      : item.method === "email"
        ? "Contact"
        : "Submit"
  const text = full ? (label === "Submit" ? action : label) : short
  const className = full ? "sd-cta" : "sd-external"
  return (
    <Button asChild size={full ? "lg" : "sm"} className={className}>
      <SubmissionLink url={item.submissionUrl} label={action}>
        {text}
      </SubmissionLink>
    </Button>
  )
}

export function Rating({ item }: { item: Summary }) {
  const label =
    item.rating === null
      ? "Rating unavailable"
      : (item.stale ? "Older score · " : "") +
        (item.measuredOn ? "Checked " + formatDate(item.measuredOn) : "")
  return (
    <span title={label} className="sd-rating">
      <span className="sd-mobile-dr">DR</span>
      <strong>{item.rating ?? "—"}</strong>
      {item.stale && <small>Stale</small>}
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function GuideLink({
  item,
  showAdded = false,
}: {
  item: Summary
  showAdded?: boolean
}) {
  return (
    <div className="browse-product">
      <DirectoryLogo item={item} />
      <div className="min-w-0">
        <div className="browse-product-title">
          <Link href={directoryPath(item.slug)} prefetch={false}>
            {item.name}
          </Link>
        </div>
        <p>{item.summary}</p>
        {showAdded && (
          <small className="sd-added">
            Added{" "}
            <time dateTime={isoDate(item.publishedAt)}>
              {formatDate(item.publishedAt)}
            </time>
          </small>
        )}
      </div>
    </div>
  )
}
