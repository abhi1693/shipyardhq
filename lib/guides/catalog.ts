import customerDiscoveryInterviews from "./articles/customer-discovery-interviews"
import recruitBetaTesters from "./articles/recruit-beta-testers"
import startupLandingPage from "./articles/startup-landing-page"
import saasPricingFirstPlan from "./articles/saas-pricing-first-plan"
import userOnboardingFirstValue from "./articles/user-onboarding-first-value"
import productLaunchChecklist from "./articles/product-launch-checklist"
import submitProductToDirectories from "./articles/submit-product-to-directories"
import newWebsiteSearchIndexing from "./articles/new-website-search-indexing"
import startupBacklinksDomainRating from "./articles/startup-backlinks-domain-rating"
import productDemoVideo from "./articles/product-demo-video"
import launchAnalyticsPlan from "./articles/launch-analytics-plan"
import customerRetentionCohortAnalysis from "./articles/customer-retention-cohort-analysis"
import type { GuideContent, GuideDefinition } from "./types"
export type {
  GuideDefinition,
  GuideSection,
  GuideFaq,
  GuideSource,
  GuideContributor,
} from "./types"

function withReadingTime(guide: GuideContent): GuideDefinition {
  const overview = [
    guide.lede,
    guide.example.title,
    ...guide.example.rows.flatMap(({ label, text }) => [label, text]),
    guide.directAnswer,
    ...guide.sections.flatMap((section) => [section.title, section.summary]),
  ]
  const quickWords = overview.join(" ").trim().split(/\s+/).length
  const additionalWords = [
    ...guide.sections.flatMap((section) => [
      ...section.paragraphs,
      ...(section.bullets ?? []),
    ]),
    ...guide.faqs.flatMap((faq) => [faq.question, faq.answer]),
  ]
    .join(" ")
    .trim()
    .split(/\s+/).length
  const wordCount = quickWords + additionalWords
  return {
    ...guide,
    wordCount,
    readingMinutes: Math.round(wordCount / 200),
    quickReadingMinutes: Math.max(1, Math.round(quickWords / 200)),
  }
}

export const GUIDES = [
  customerRetentionCohortAnalysis,
  launchAnalyticsPlan,
  productDemoVideo,
  startupBacklinksDomainRating,
  newWebsiteSearchIndexing,
  submitProductToDirectories,
  productLaunchChecklist,
  userOnboardingFirstValue,
  saasPricingFirstPlan,
  startupLandingPage,
  recruitBetaTesters,
  customerDiscoveryInterviews,
].map(withReadingTime)
export const GUIDE_SLUGS = GUIDES.map((guide) => guide.slug)
export function getGuide(slug: string) {
  return GUIDES.find((guide) => guide.slug === slug)
}
