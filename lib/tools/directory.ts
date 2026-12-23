import type { FreeToolSlug } from "./types"

// Keep the directory scannable. Tool pages use the full catalog descriptions.
export const directorySummaries = {
  "seo-audit": "Scan a public page and prioritize fixes.",
  "bulk-seo-audit": "Find common issues across up to 10 URLs.",
  "seo-comparison": "Compare SEO signals for up to 5 pages.",
  "core-web-vitals-checker": "Run PageSpeed on mobile or desktop.",
  "seo-audit-checklist": "Track progress through 50 SEO checks.",
  "serp-preview-meta-tag-generator":
    "Preview a Google result and copy the HTML tags.",
  "open-graph-social-preview-generator":
    "Preview link cards and generate Open Graph and X tags.",
  "startup-keyword-generator":
    "Find keyword ideas for your product and audience.",
  "product-description-seo-grader":
    "Check your copy for a clear audience and outcome.",
  "seo-url-slug-generator": "Turn a page title into a readable URL slug.",
  "product-screenshot-alt-text-generator":
    "Describe the action shown in a screenshot.",
  "startup-faq-schema-generator": "Write FAQs and generate matching JSON-LD.",
  "software-application-schema-generator":
    "Create JSON-LD for a web, mobile or desktop app.",
  "robots-txt-ai-crawler-generator":
    "Set crawl rules for search engines and AI bots.",
  "xml-sitemap-generator": "Turn a list of URLs into a downloadable sitemap.",
  "schema-markup-generator":
    "Build JSON-LD for products, articles, events and more.",
  "meta-tag-generator":
    "Write HTML tags for titles, descriptions and indexing.",
  "hreflang-generator": "Link language versions of the same page.",
  "keyword-density-checker": "Spot overused words and phrases in your copy.",
  "redirect-generator": "Create 301 and 302 rules for old URLs.",
  "disavow-file-generator": "Format and validate a list of unwanted backlinks.",
  "word-counter": "Count words and characters. Estimate reading time.",
  "utm-builder": "Tag campaign links by source and medium.",
  "launch-url-qr-code": "Turn a launch link into a printable SVG QR code.",
  "color-contrast-checker":
    "Check text and background colors against WCAG targets.",
  "markdown-to-html": "Convert Markdown into HTML you can copy or download.",
  "html-entity-converter": "Encode or decode special characters in HTML.",
  "invisible-character-checker": "Locate hidden spaces and Unicode controls.",
  "search-console-csv-analyzer":
    "Compare clicks, impressions and CTR in a CSV export.",
  "sitemap-diff": "See which URLs were added or removed.",
  "redirect-map-checker": "Find redirect loops, chains and duplicate rules.",
  "tracking-url-cleaner": "Remove tracking tags while keeping page settings.",
  "url-inspector": "Break a URL into its path, parameters and fragment.",
  "url-component-encoder": "Encode or decode a single query value.",
  "canonical-tag-generator": "Point duplicate pages to the preferred URL.",
  "link-extractor": "List destinations and anchor text from a page.",
  "heading-outline-checker": "Review heading order and spot skipped levels.",
  "image-alt-text-checker": "Find missing or empty alt text on a page.",
  "html-to-text": "Extract readable text from a public page.",
  "keyword-list-cleaner": "Remove duplicate phrases and extra spaces.",
  "markdown-link-extractor": "List link labels and URLs in a Markdown file.",
  "markdown-table-of-contents":
    "Turn headings into a linked table of contents.",
  "json-ld-inspector": "Review schema types and catch syntax errors.",
  "xml-sitemap-checker": "Check a sitemap for invalid or duplicate URLs.",
  "organic-ctr-calculator":
    "Calculate click-through rate from search impressions.",
  "landing-page-conversion-rate": "Measure how many visits turn into signups.",
  "responsive-srcset-generator":
    "Build a srcset from image URLs and pixel widths.",
  "social-meta-inspector": "Check a live page for missing social preview tags.",
  "hreflang-checker": "Review alternate URLs by language and region.",
  "image-format-converter": "Convert between PNG, JPEG and WebP.",
  "image-cropper": "Crop a screenshot to a square, portrait or wide PNG.",
  "web-image-optimizer": "Reduce image size and compare export quality.",
  "landing-image-resizer": "Resize an image by dimensions or percentage.",
  "open-graph-image-maker": "Make a 1200 × 630 preview from a screenshot.",
  "favicon-png-generator": "Turn a logo into a square PNG favicon.",
} satisfies Record<FreeToolSlug, string>
