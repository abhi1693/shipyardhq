export const categories = [
  "On-page",
  "Technical",
  "Content",
  "Authority",
  "Measurement",
] as const
export type Category = (typeof categories)[number]
export type Check = {
  id: string
  legacy: string
  category: Category
  label: string
}

// Legacy IDs depended on row order. Keep them explicit so reordering a group
// never changes which tasks were checked in an existing browser.
export const checks: Check[] = [
  {
    id: "title",
    legacy: "on-page-1",
    category: "On-page",
    label: "Give each page a unique, descriptive title.",
  },
  {
    id: "description",
    legacy: "on-page-2",
    category: "On-page",
    label: "Write a distinct meta description for each page.",
  },
  {
    id: "heading",
    legacy: "on-page-3",
    category: "On-page",
    label: "Use a main heading that describes the page.",
  },
  {
    id: "outline",
    legacy: "on-page-4",
    category: "On-page",
    label: "Nest subheadings in a logical order.",
  },
  {
    id: "canonical",
    legacy: "on-page-5",
    category: "On-page",
    label: "Point canonical tags to the preferred URLs.",
  },
  {
    id: "url",
    legacy: "on-page-6",
    category: "On-page",
    label: "Use short, readable page URLs.",
  },
  {
    id: "internal",
    legacy: "on-page-7",
    category: "On-page",
    label: "Link related pages with descriptive text.",
  },
  {
    id: "alt",
    legacy: "on-page-8",
    category: "On-page",
    label:
      "Add useful alt text to images and empty alt text to decorative images.",
  },
  {
    id: "og",
    legacy: "on-page-9",
    category: "On-page",
    label: "Check the title, description and image in social previews.",
  },
  {
    id: "x",
    legacy: "on-page-10",
    category: "On-page",
    label: "Preview the link on X.",
  },
  {
    id: "claims",
    legacy: "on-page-11",
    category: "On-page",
    label: "Verify contact details, prices and product claims.",
  },
  {
    id: "schema",
    legacy: "on-page-12",
    category: "On-page",
    label: "Match structured data to the visible page content.",
  },
  {
    id: "status",
    legacy: "technical-1",
    category: "Technical",
    label: "Check that canonical pages return a successful response.",
  },
  {
    id: "https",
    legacy: "technical-2",
    category: "Technical",
    label: "Redirect HTTP to the preferred HTTPS address.",
  },
  {
    id: "robots",
    legacy: "technical-3",
    category: "Technical",
    label: "Allow crawlers to access required pages and assets in robots.txt.",
  },
  {
    id: "noindex",
    legacy: "technical-4",
    category: "Technical",
    label: "Remove unintended noindex directives.",
  },
  {
    id: "sitemap",
    legacy: "technical-5",
    category: "Technical",
    label: "Include only indexable canonical URLs in the XML sitemap.",
  },
  {
    id: "redirects",
    legacy: "technical-6",
    category: "Technical",
    label: "Remove redirect chains and loops.",
  },
  {
    id: "errors",
    legacy: "technical-7",
    category: "Technical",
    label: "Return 404 or 410 for missing pages.",
  },
  {
    id: "mobile",
    legacy: "technical-8",
    category: "Technical",
    label: "Check the viewport and layout on mobile.",
  },
  {
    id: "vitals",
    legacy: "technical-9",
    category: "Technical",
    label: "Review Core Web Vitals for real visitors.",
  },
  {
    id: "render",
    legacy: "technical-10",
    category: "Technical",
    label: "Verify that JavaScript preserves the main content and metadata.",
  },
  {
    id: "languages",
    legacy: "technical-11",
    category: "Technical",
    label: "Check language tags and reciprocal hreflang links.",
  },
  {
    id: "secure",
    legacy: "technical-12",
    category: "Technical",
    label: "Check HTTPS certificates, mixed content and security headers.",
  },
  {
    id: "intent",
    legacy: "content-1",
    category: "Content",
    label: "Answer the main question behind the search.",
  },
  {
    id: "facts",
    legacy: "content-2",
    category: "Content",
    label: "Verify facts and figures against current sources.",
  },
  {
    id: "intro",
    legacy: "content-3",
    category: "Content",
    label: "Make the purpose of the page clear in the introduction.",
  },
  {
    id: "terms",
    legacy: "content-4",
    category: "Content",
    label: "Use the terms your audience searches for naturally.",
  },
  {
    id: "repetition",
    legacy: "content-5",
    category: "Content",
    label: "Remove repetitive wording.",
  },
  {
    id: "original",
    legacy: "content-6",
    category: "Content",
    label: "Include original examples, screenshots or data.",
  },
  {
    id: "author",
    legacy: "content-7",
    category: "Content",
    label: "Identify the author or editorial team.",
  },
  {
    id: "dates",
    legacy: "content-8",
    category: "Content",
    label: "Show update dates on time-sensitive content.",
  },
  {
    id: "overlap",
    legacy: "content-9",
    category: "Content",
    label: "Merge or differentiate pages that cover the same topic.",
  },
  {
    id: "next",
    legacy: "content-10",
    category: "Content",
    label: "Give readers a clear next step.",
  },
  {
    id: "identity",
    legacy: "authority-1",
    category: "Authority",
    label: "Make site ownership clear.",
  },
  {
    id: "policies",
    legacy: "authority-2",
    category: "Authority",
    label: "Check that editorial, privacy and terms pages are accessible.",
  },
  {
    id: "sources",
    legacy: "authority-3",
    category: "Authority",
    label: "Link important claims to primary sources.",
  },
  {
    id: "mentions",
    legacy: "authority-4",
    category: "Authority",
    label: "Review earned links and unlinked brand mentions.",
  },
  {
    id: "sponsorship",
    legacy: "authority-5",
    category: "Authority",
    label: "Disclose paid placements and label sponsored links.",
  },
  {
    id: "profiles",
    legacy: "authority-6",
    category: "Authority",
    label: "Keep product details consistent across public profiles.",
  },
  {
    id: "moderation",
    legacy: "authority-7",
    category: "Authority",
    label: "Check moderation and spam controls for user submissions.",
  },
  {
    id: "reputation",
    legacy: "authority-8",
    category: "Authority",
    label: "Assign someone to handle reputation issues.",
  },
  {
    id: "ownership",
    legacy: "measurement-1",
    category: "Measurement",
    label: "Verify Search Console access for every relevant hostname.",
  },
  {
    id: "traffic",
    legacy: "measurement-2",
    category: "Measurement",
    label: "Exclude internal and test traffic from analytics.",
  },
  {
    id: "conversions",
    legacy: "measurement-3",
    category: "Measurement",
    label: "Test conversion tracking against real product goals.",
  },
  {
    id: "campaign",
    legacy: "measurement-4",
    category: "Measurement",
    label: "Use consistent campaign names and UTM parameters.",
  },
  {
    id: "coverage",
    legacy: "measurement-5",
    category: "Measurement",
    label: "Review sitemap coverage and indexing errors.",
  },
  {
    id: "queries",
    legacy: "measurement-6",
    category: "Measurement",
    label: "Compare search queries with the pages visitors land on.",
  },
  {
    id: "changes",
    legacy: "measurement-7",
    category: "Measurement",
    label: "Record site changes alongside traffic data.",
  },
  {
    id: "owner",
    legacy: "measurement-8",
    category: "Measurement",
    label: "Assign an owner and date for the next review.",
  },
]

export function checklistMarkdown(completed: ReadonlySet<string>) {
  const lines = [
    "# SEO audit checklist",
    "",
    `Progress: ${completed.size}/${checks.length}`,
    "",
  ]
  for (const category of categories) {
    const group = checks.filter((item) => item.category === category)
    const done = group.filter((item) => completed.has(item.id)).length
    lines.push(
      `## ${category} (${done}/${group.length})`,
      "",
      ...group.map(
        (item) => `- [${completed.has(item.id) ? "x" : " "}] ${item.label}`,
      ),
      "",
    )
  }
  return lines.join("\n")
}
