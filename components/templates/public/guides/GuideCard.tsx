import { formatGuideDate } from "@/lib/guides/provenance"
import Image from "next/image"
import Link from "next/link"
import type { GuideDefinition } from "@/lib/guides/catalog"
import { guidePath } from "@/lib/routes"

export function GuideCard({
  guide,
  heading: Heading = "h2",
}: {
  guide: GuideDefinition
  heading?: "h2" | "h3"
}) {
  return (
    <li className="guide-card">
      {guide.cover && (
        <Image
          alt=""
          src={guide.cover}
          width={1024}
          height={506}
          unoptimized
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
