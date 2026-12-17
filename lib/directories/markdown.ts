import {
  DIRECTORIES_PATH,
  EDITORIAL_POLICY_PATH,
  directoryCollectionPath,
  directoryPath,
} from "@/lib/routes"
import { resolveSiteUrl } from "@/lib/siteConfig"
import {
  categoryLabels,
  isoDate,
  linkEvidenceLabels,
  methodLabels,
  pricingLabels,
  submissionLabel,
  type Directory,
} from "./catalog"
import { getGuide, getListing, type CollectionLink } from "./collections"
import { directoryAuthor } from "./seo"
import { linkArticle } from "./article"
import {
  guideDescription,
  guideTitle,
  guideFacts,
  linkDescription,
  submissionFaqs,
} from "./content"

function collectionList(links: CollectionLink[], current?: string) {
  return links
    .filter((link) => link.slug !== current)
    .map(
      (link) =>
        "- [" +
        link.label +
        "](" +
        resolveSiteUrl() +
        directoryCollectionPath(link.slug) +
        ")",
    )
    .join("\n")
}

export function submissionMarkdown(path: string, directories: Directory[]) {
  const match = path.match(
    /^\/directories(?:\/(collections\/)?([a-z0-9-]+))?\/?$/,
  )
  if (!match) return null
  const [, collection, slug] = match
  const base = resolveSiteUrl()
  const canonical = base + path.replace(/\/$/, "")
  const location = [
    "Canonical: " + canonical,
    "Markdown alternate: " + canonical + ".md",
  ]
  const home = "[All startup directories](" + base + DIRECTORIES_PATH + ")"
  if (!slug || collection) {
    const listing = getListing(directories, slug)
    if (!listing) return null
    return [
      "# " + listing.title,
      "",
      ...location,
      "",
      listing.description,
      "",
      ...listing.items.map(
        (item) =>
          "- [" +
          item.name +
          "](" +
          base +
          directoryPath(item.slug) +
          ") — " +
          categoryLabels[item.category] +
          ", " +
          pricingLabels[item.pricing] +
          ". " +
          item.summary,
      ),
      "",
      linkArticle(listing.article, directories, base),
      "",
      ...(!slug
        ? submissionFaqs.flatMap((f) => ["## " + f.question, "", f.answer, ""])
        : []),
      "## Related collections",
      "",
      collectionList(listing.links, slug),
      "",
      slug ? home : "",
      "",
    ].join("\n")
  }
  const guide = getGuide(directories, slug)
  if (!guide) return null
  const { item, similar, links } = guide
  const rating =
    item.rating !== null && item.ratings[0]
      ? "Domain Rating by [Ahrefs](https://ahrefs.com/) " +
        item.rating +
        " (" +
        (item.stale ? "stale, " : "") +
        isoDate(item.ratings[0].measuredOn) +
        ")"
      : "Rating unavailable"
  return [
    "# " + guideTitle(item),
    "",
    ...location,
    "By [" + directoryAuthor + "](" + base + EDITORIAL_POLICY_PATH + ")",
    ...(item.publishedAt ? ["Published: " + isoDate(item.publishedAt)] : []),
    "Guide checked: " + isoDate(item.verifiedAt),
    "",
    guideDescription(item),
    "",
    item.eligibility,
    "",
    "- " + pricingLabels[item.pricing] + " · " + methodLabels[item.method],
    "- " + linkDescription(item),
    "- " + rating,
    "",
    "## What to prepare",
    "",
    ...item.requirements.map((r) => "- " + r),
    "",
    "## How to submit",
    "",
    ...item.steps.map((step, i) => i + 1 + ". " + step),
    "",
    "[" + submissionLabel(item) + "](" + item.submissionUrl + ")",
    "",
    ...(item.article ? [linkArticle(item.article, directories, base), ""] : []),
    ...guideFacts(item).flatMap(({ question, answer }) => [
      "## " + question,
      "",
      answer,
      "",
    ]),
    "[Official source](" + item.sourceUrl + ")",
    ...(item.linkSourceUrl && item.linkSourceUrl !== item.sourceUrl
      ? [
          "[" +
            linkEvidenceLabels[item.linkEvidence] +
            "](" +
            item.linkSourceUrl +
            ")",
        ]
      : []),
    "",
    "## Related directories",
    "",
    ...similar.map(
      (d) => "- [" + d.name + "](" + base + directoryPath(d.slug) + ")",
    ),
    collectionList(links),
    "",
    home,
    "",
  ].join("\n")
}
