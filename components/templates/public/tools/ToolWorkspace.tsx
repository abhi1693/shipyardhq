"use client"

import dynamic from "next/dynamic"
import type { ComponentType } from "react"

import {
  IMAGE_TOOL_SLUGS,
  SOURCE_TOOL_SLUGS,
  type FreeToolSlug,
} from "@/lib/tools/types"

const TOOL_WORKSPACES = {
  "launch-url-qr-code": dynamic(() =>
    import("@/components/organisms/tools/LaunchQrTool").then(
      (m) => m.LaunchQrTool,
    ),
  ),
  "color-contrast-checker": dynamic(() =>
    import("@/components/organisms/tools/ContrastTool").then(
      (m) => m.ContrastTool,
    ),
  ),
  "serp-preview-meta-tag-generator": dynamic(() =>
    import("@/components/organisms/tools/SerpPreviewTool").then(
      (module) => module.SerpPreviewTool,
    ),
  ),
  "open-graph-social-preview-generator": dynamic(() =>
    import("@/components/organisms/tools/OpenGraphSocialPreviewGeneratorTool").then(
      (module) => module.OpenGraphSocialPreviewGeneratorTool,
    ),
  ),
  "startup-keyword-generator": dynamic(() =>
    import("@/components/organisms/tools/StartupKeywordGeneratorTool").then(
      (module) => module.StartupKeywordGeneratorTool,
    ),
  ),
  "product-description-seo-grader": dynamic(() =>
    import("@/components/organisms/tools/ProductDescriptionSeoGraderTool").then(
      (module) => module.ProductDescriptionSeoGraderTool,
    ),
  ),
  "seo-url-slug-generator": dynamic(() =>
    import("@/components/organisms/tools/SeoUrlSlugGeneratorTool").then(
      (module) => module.SeoUrlSlugGeneratorTool,
    ),
  ),
  "product-screenshot-alt-text-generator": dynamic(() =>
    import("@/components/organisms/tools/ScreenshotAltTextGeneratorTool").then(
      (module) => module.ScreenshotAltTextGeneratorTool,
    ),
  ),
  "startup-faq-schema-generator": dynamic(() =>
    import("@/components/organisms/tools/StartupFaqSchemaGeneratorTool").then(
      (module) => module.StartupFaqSchemaGeneratorTool,
    ),
  ),
  "software-application-schema-generator": dynamic(() =>
    import("@/components/organisms/tools/SoftwareApplicationSchemaGeneratorTool").then(
      (module) => module.SoftwareApplicationSchemaGeneratorTool,
    ),
  ),
  "robots-txt-ai-crawler-generator": dynamic(() =>
    import("@/components/organisms/tools/RobotsTxtAiCrawlerGeneratorTool").then(
      (module) => module.RobotsTxtAiCrawlerGeneratorTool,
    ),
  ),
  "xml-sitemap-generator": dynamic(() =>
    import("@/components/organisms/tools/XmlSitemapGeneratorTool").then(
      (module) => module.XmlSitemapGeneratorTool,
    ),
  ),
  "seo-audit": dynamic(() =>
    import("@/components/organisms/tools/SeoAuditTools").then(
      (module) => module.SeoAuditTool,
    ),
  ),
  "bulk-seo-audit": dynamic(() =>
    import("@/components/organisms/tools/SeoAuditTools").then(
      (module) => module.BulkSeoAuditTool,
    ),
  ),
  "seo-comparison": dynamic(() =>
    import("@/components/organisms/tools/SeoAuditTools").then(
      (module) => module.SeoComparisonTool,
    ),
  ),
  "schema-markup-generator": dynamic(() =>
    import("@/components/organisms/tools/SchemaMarkupGeneratorTool").then(
      (module) => module.SchemaMarkupGeneratorTool,
    ),
  ),
  "core-web-vitals-checker": dynamic(() =>
    import("@/components/organisms/tools/CoreWebVitalsTool").then(
      (module) => module.CoreWebVitalsTool,
    ),
  ),
  "meta-tag-generator": dynamic(() =>
    import("@/components/organisms/tools/MetaTagGeneratorTool").then(
      (module) => module.MetaTagGeneratorTool,
    ),
  ),
  "hreflang-generator": dynamic(() =>
    import("@/components/organisms/tools/HreflangGeneratorTool").then(
      (module) => module.HreflangGeneratorTool,
    ),
  ),
  "keyword-density-checker": dynamic(() =>
    import("@/components/organisms/tools/TextAnalysisTools").then(
      (module) => module.KeywordDensityTool,
    ),
  ),
  "redirect-generator": dynamic(() =>
    import("@/components/organisms/tools/RedirectGeneratorTool").then(
      (module) => module.RedirectGeneratorTool,
    ),
  ),
  "disavow-file-generator": dynamic(() =>
    import("@/components/organisms/tools/DisavowFileGeneratorTool").then(
      (module) => module.DisavowFileGeneratorTool,
    ),
  ),
  "word-counter": dynamic(() =>
    import("@/components/organisms/tools/TextAnalysisTools").then(
      (module) => module.WordCounterTool,
    ),
  ),
  "utm-builder": dynamic(() =>
    import("@/components/organisms/tools/UtmBuilderTool").then(
      (module) => module.UtmBuilderTool,
    ),
  ),
  "seo-audit-checklist": dynamic(() =>
    import("@/components/organisms/tools/SeoAuditChecklistTool").then(
      (module) => module.SeoAuditChecklistTool,
    ),
  ),
} satisfies Record<Exclude<FreeToolSlug, SourceSlug | ImageSlug>, ComponentType>
type SourceSlug = (typeof SOURCE_TOOL_SLUGS)[number]
type ImageSlug = (typeof IMAGE_TOOL_SLUGS)[number]
function isSource(slug: FreeToolSlug): slug is SourceSlug {
  return SOURCE_TOOL_SLUGS.some((item) => item === slug)
}
function isImage(slug: FreeToolSlug): slug is ImageSlug {
  return IMAGE_TOOL_SLUGS.some((item) => item === slug)
}
const SourceWorkspace = dynamic(() =>
  import("@/components/organisms/tools/LocalSourceTool").then(
    (m) => m.LocalSourceTool,
  ),
)
const ImageWorkspace = dynamic(() =>
  import("@/components/organisms/tools/LaunchImageTool").then(
    (m) => m.LaunchImageTool,
  ),
)

export function ToolWorkspace({ slug }: { slug: FreeToolSlug }) {
  if (isSource(slug)) return <SourceWorkspace key={slug} slug={slug} />
  if (isImage(slug)) return <ImageWorkspace key={slug} slug={slug} />
  const Workspace = TOOL_WORKSPACES[slug]
  return <Workspace />
}
