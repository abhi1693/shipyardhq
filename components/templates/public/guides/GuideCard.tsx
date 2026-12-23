import { formatGuideDate } from "@/lib/guides/provenance"
import { GuideCover } from "@/components/atoms/guide-cover"
import Link from "next/link"
import type { GuideDefinition } from "@/lib/guides/catalog"
import { guidePath } from "@/lib/routes"

export function GuideCard({
  guide,
  eager,
  sizes = "(max-width: 600px) 90vw, (max-width: 959px) 45vw, 24vw",
  heading: Heading = "h2",
}: {
  guide: GuideDefinition
  eager?: boolean
  sizes?: string
  heading?: "h2" | "h3"
}) {
  return (
    <li className="guide-card">
      {guide.cover && (
        <GuideCover
          eager={eager}
          sizes={sizes}
          src={guide.cover}
          className="guide-card-image"
        />
      )}
      <div className="guide-card-meta">
        <span>{guide.eyebrow}</span>
        <span>{guide.readingMinutes} min read</span>
      </div>
      <Heading>
        <Link href={guidePath(guide.slug)}>{guide.title}</Link>
      </Heading>
      <p>{guide.metaDescription}</p>
      <time dateTime={guide.editionDate}>
        {formatGuideDate(guide.editionDate)}
      </time>
    </li>
  )
}
