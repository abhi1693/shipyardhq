export type GuideSection = {
  id: string
  navTitle?: string
  title: string
  summary: string
  paragraphs: readonly string[]
  bullets?: readonly string[]
}

export type GuideFaq = {
  question: string
  answer: string
}

export type GuideContributor = {
  name: string
  type: "Person" | "Organization"
  url?: string
}

export type GuideSource = {
  title: string
  url: string
  supports: string
}

export type GuideContent = {
  slug: string
  cover?: string
  title: string
  metaDescription: string
  eyebrow: string
  lede: string
  example: { title: string; rows: readonly { label: string; text: string }[] }
  directAnswer: string
  editionDate: string
  // Historical publication dates must remain absent until verified.
  publishedAt?: string
  updatedAt: string
  factCheckedAt?: string
  author?: GuideContributor
  reviewer?: GuideContributor
  sources?: readonly GuideSource[]
  sections: readonly GuideSection[]
  faqs: readonly GuideFaq[]
  relatedSlugs: readonly string[]
}

export type GuideDefinition = GuideContent & {
  wordCount: number
  readingMinutes: number
  quickReadingMinutes: number
}
