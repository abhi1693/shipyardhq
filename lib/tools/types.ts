export const IMAGE_TOOL_SLUGS = [
  "image-format-converter",
  "image-cropper",
  "web-image-optimizer",
  "landing-image-resizer",
  "open-graph-image-maker",
  "favicon-png-generator",
] as const

export const SOURCE_TOOL_SLUGS = [
  "markdown-to-html",
  "html-entity-converter",
  "invisible-character-checker",
  "search-console-csv-analyzer",
  "sitemap-diff",
  "redirect-map-checker",
  "tracking-url-cleaner",
  "url-inspector",
  "url-component-encoder",
  "canonical-tag-generator",
  "link-extractor",
  "heading-outline-checker",
  "image-alt-text-checker",
  "html-to-text",
  "keyword-list-cleaner",
  "markdown-link-extractor",
  "markdown-table-of-contents",
  "json-ld-inspector",
  "xml-sitemap-checker",
  "organic-ctr-calculator",
  "landing-page-conversion-rate",
  "responsive-srcset-generator",
  "social-meta-inspector",
  "hreflang-checker",
] as const

export const FREE_TOOL_SLUGS = [
  "serp-preview-meta-tag-generator",
  "open-graph-social-preview-generator",
  "startup-keyword-generator",
  "product-description-seo-grader",
  "seo-url-slug-generator",
  "product-screenshot-alt-text-generator",
  "startup-faq-schema-generator",
  "software-application-schema-generator",
  "robots-txt-ai-crawler-generator",
  "xml-sitemap-generator",
  "seo-audit",
  "bulk-seo-audit",
  "seo-comparison",
  "schema-markup-generator",
  "core-web-vitals-checker",
  "meta-tag-generator",
  "hreflang-generator",
  "keyword-density-checker",
  "redirect-generator",
  "disavow-file-generator",
  "word-counter",
  "utm-builder",
  "seo-audit-checklist",
  "launch-url-qr-code",
  "color-contrast-checker",
  ...IMAGE_TOOL_SLUGS,
  ...SOURCE_TOOL_SLUGS,
] as const

export type FreeToolSlug = (typeof FREE_TOOL_SLUGS)[number]

export type FreeToolIconName =
  | "search"
  | "share"
  | "keywords"
  | "description"
  | "link"
  | "image"
  | "faq"
  | "schema"
  | "bot"
  | "sitemap"
  | "audit"
  | "compare"
  | "speed"
  | "globe"
  | "redirect"
  | "shield"
  | "counter"
  | "campaign"
  | "checklist"

export type FreeToolCategory =
  | "Search appearance"
  | "Keyword research"
  | "On-page SEO"
  | "Structured data"
  | "Technical SEO"
  | "SEO auditing"
  | "Content analysis"
  | "Marketing utilities"

export interface FreeToolGuideSection {
  title: string
  body: string
}

export interface FreeToolFaq {
  question: string
  answer: string
}

export interface FreeToolDefinition {
  slug: FreeToolSlug
  name: string
  /** Optional shorter search title used when the display name plus site suffix is too long. */
  seoTitle?: string
  shortName: string
  description: string
  metaDescription: string
  category: FreeToolCategory
  icon: FreeToolIconName
  resultLabel: string
  features: readonly string[]
  guide: readonly FreeToolGuideSection[]
  faqs: readonly FreeToolFaq[]
  relatedTools: readonly FreeToolSlug[]
}
