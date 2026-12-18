import type { Metadata } from "next"
import { buildPageMetadata } from "@/lib/metadata"
import {
  DIRECTORIES_PATH,
  directoryPath,
  EDITORIAL_POLICY_PATH,
} from "@/lib/routes"
import { resolveSiteUrl, siteConfig } from "@/lib/siteConfig"
import { SEARCH_PAGE_TYPE } from "@/lib/site-search"
import { categoryLabels, linkEvidenceLabels, type Directory } from "./catalog"
import { articleText } from "./article"
import { guideDescription, guideFacts, guideTitle } from "./content"

export const directoryAuthor = "Shipyard HQ Editorial Team"
export const directoryImagePath = (path: string) =>
  path === DIRECTORIES_PATH
    ? "/og/directories/catalog.png"
    : path.startsWith(DIRECTORIES_PATH + "/collections/")
      ? "/og" + path + ".png"
      : "/og/directories/guides/" +
        path.slice(DIRECTORIES_PATH.length + 1) +
        ".png"

export function directoryPageMetadata(
  title: string,
  description: string,
  path: string,
  item?: Directory,
): Metadata {
  const base = resolveSiteUrl()
  const ownGuide = item?.name === siteConfig.name
  const images = [
    {
      url: base + directoryImagePath(path),
      width: 1200,
      height: 630,
      alt: ownGuide ? title : title + " | " + siteConfig.name,
    },
  ]
  const metadata = buildPageMetadata({
    title,
    description,
    canonical: path,
    openGraph: item
      ? {
          type: "article",
          images,
          publishedTime: item.publishedAt?.toISOString(),
          modifiedTime: item.updatedAt.toISOString(),
          authors: [base + EDITORIAL_POLICY_PATH],
          section: categoryLabels[item.category],
        }
      : { type: "website", images },
    twitter: { card: "summary_large_image", images },
  })
  return {
    ...metadata,
    title: ownGuide ? { absolute: title } : metadata.title,
    authors: item
      ? [{ name: directoryAuthor, url: base + EDITORIAL_POLICY_PATH }]
      : undefined,
    other: {
      ...metadata.other,
      [SEARCH_PAGE_TYPE]: item ? "Shipyard guides" : "Directory",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  }
}

export function submissionArticle(item: Directory) {
  const base = resolveSiteUrl()
  const url = base + directoryPath(item.slug)
  const title = guideTitle(item)
  const author = {
    "@type": "Organization",
    name: directoryAuthor,
    url: base + EDITORIAL_POLICY_PATH,
  }
  const publisher = {
    "@type": "Organization",
    "@id": base + "#organization",
    name: siteConfig.name,
    url: base,
  }
  const citation = [
    { name: item.name + " submission information", url: item.sourceUrl },
    ...(item.linkSourceUrl && item.linkSourceUrl !== item.sourceUrl
      ? [
          {
            name:
              item.name +
              " " +
              linkEvidenceLabels[item.linkEvidence].toLowerCase(),
            url: item.linkSourceUrl,
          },
        ]
      : []),
  ].map((source) => ({ "@type": "WebPage", ...source }))
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": url + "#article",
    url,
    headline: title,
    description: guideDescription(item),
    mainEntityOfPage: { "@id": url + "#webpage" },
    datePublished: item.publishedAt?.toISOString(),
    dateModified: item.updatedAt.toISOString(),
    author,
    publisher,
    citation,
    image: base + directoryImagePath(directoryPath(item.slug)),
    articleSection: categoryLabels[item.category],
    inLanguage: "en",
    isAccessibleForFree: true,
    about: {
      "@type": "WebSite",
      name: item.name,
      url: "https://" + item.domain + "/",
    },
    mainEntity: { "@id": url + "#submission" },
    articleBody: [
      guideDescription(item),
      item.eligibility,
      ...item.requirements,
      ...item.steps,
      ...(item.article ? [articleText(item.article)] : []),
      ...guideFacts(item).map((f) => f.answer),
    ].join("\n"),
  }
  const instructions = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "@id": url + "#submission",
    name: title,
    description: item.eligibility,
    url,
    author,
    publisher,
    step: item.steps.map((step, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      text: step,
      url: url + "#step-" + (i + 1),
    })),
  }
  return { article, instructions }
}
