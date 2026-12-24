import type { FreeToolDefinition } from "./types"

type LocalTool = Pick<
  FreeToolDefinition,
  "slug" | "name" | "category" | "icon" | "description" | "relatedTools"
> & {
  example: string
  followups: FreeToolDefinition["faqs"]
  input: string
  feature: string
  output: string
  question: string
  answer: string
  tip: string
  guidance: string
}

const tools: LocalTool[] = [
  {
    slug: "launch-url-qr-code",
    name: "Launch URL QR Code Generator",
    category: "Marketing utilities",
    icon: "campaign",
    description:
      "Generate a scannable QR code for your product launch, event poster or press kit. Preview the destination and download a scalable SVG for print.",
    input: "Enter a product or campaign URL",
    feature: "Preview the encoded destination",
    output: "A downloadable vector QR code",
    tip: "Test the printed size",
    guidance:
      "Scan a proof on a phone at the distance readers will use. Keep the white margin when placing the graphic on a flyer.",
    example:
      "An event poster can point to your launch page with a different UTM campaign from the link on your booth handout.",
    question: "Can I change the destination after printing?",
    answer:
      "The code stores the exact link. To change where it leads later, encode a URL you control and update its redirect.",
    followups: [
      {
        question: "Will campaign parameters survive?",
        answer:
          "Yes. The encoded address includes its query string and fragment. The destination shown under the preview is what scanners open.",
      },
      {
        question: "Why use SVG for print?",
        answer:
          "A vector image keeps the square modules sharp when resized. Scale both dimensions together and keep the background clear.",
      },
    ],
    relatedTools: ["utm-builder", "url-inspector", "tracking-url-cleaner"],
  },
  {
    slug: "color-contrast-checker",
    name: "Color Contrast Checker",
    category: "On-page SEO",
    icon: "audit",
    description:
      "Check text and background colors on your landing page. See the contrast ratio, preview the color pair, and compare normal and large text against WCAG targets.",
    input: "Enter two hex colors",
    feature: "Compare normal and large text",
    output: "A contrast ratio and AA and AAA results",
    tip: "Test the actual background",
    guidance:
      "Check button labels against their button fill and body copy against the page surface. Repeat for hover states if their colors change.",
    example:
      "White text on a white card scores 1:1. Replacing the text with black raises the ratio to 21:1.",
    question: "Which hex formats can I use?",
    answer:
      "Use three or six digits with an optional leading hash. Use the final solid colors from your design.",
    followups: [
      {
        question: "Which text counts as large?",
        answer:
          "For these WCAG thresholds, large text is at least 18 points, or 14 points and bold. That corresponds to about 24 or 18.7 CSS pixels.",
      },
      {
        question: "How should I check text over a photograph?",
        answer:
          "Sample the lowest-contrast area behind the letters or add a solid backdrop. This tool compares one solid color pair at a time.",
      },
    ],
    relatedTools: [
      "seo-audit",
      "core-web-vitals-checker",
      "product-screenshot-alt-text-generator",
    ],
  },
  {
    slug: "markdown-to-html",
    name: "Markdown to HTML Converter",
    category: "Content analysis",
    icon: "description",
    description:
      "Convert Markdown launch notes, README sections and product descriptions into an HTML fragment. Copy headings, lists and links or download the finished HTML.",
    input: "Paste a Markdown draft",
    feature: "Convert CommonMark headings, links and lists",
    output: "A copyable HTML fragment",
    tip: "Choose a heading level for the destination",
    guidance:
      "If your CMS supplies the page title, start sections at level two. Keep link text descriptive so readers know where it leads.",
    example:
      "A Markdown list of release highlights becomes a semantic HTML list, ready to insert below your announcement.",
    question: "Is this a complete HTML document?",
    answer:
      "The output is a fragment designed for an HTML block or template. Your site supplies the document head and surrounding page.",
    followups: [
      {
        question: "What happens to embedded HTML?",
        answer:
          "Raw HTML in the Markdown is escaped and appears as text. Standard Markdown links, headings, images and lists are converted.",
      },
      {
        question: "Are GitHub tables supported?",
        answer:
          "This converter uses CommonMark. GitHub-specific features such as pipe tables and task-list controls require a different renderer.",
      },
    ],
    relatedTools: [
      "markdown-table-of-contents",
      "markdown-link-extractor",
      "html-entity-converter",
    ],
  },
  {
    slug: "html-entity-converter",
    name: "HTML Entity Encoder and Decoder",
    category: "Technical SEO",
    icon: "description",
    description:
      "Encode special characters in launch copy for HTML or decode named and numeric entities into readable text before pasting a product listing into your CMS.",
    input: "Paste text or entity references",
    feature: "Choose encoding or decoding",
    output: "Copyable converted text",
    tip: "Match the paste destination",
    guidance:
      "Use encoded copy in HTML source. For a plain text title field, use the decoded text and let the CMS escape it when publishing.",
    example:
      "A listing imported as Research &amp; Design decodes to Research & Design for a plain text field.",
    question: "What does encoding change?",
    answer:
      "Ampersands, angle brackets and quotation marks become entity references. Other letters and punctuation stay readable.",
    followups: [
      {
        question: "Can I decode numeric references?",
        answer:
          "Yes. Both decimal and hexadecimal character references are supported alongside HTML named entities.",
      },
      {
        question: "Does decoding render the HTML?",
        answer:
          "The result is displayed as text. Decoding changes character references, so you can inspect exactly what you will copy.",
      },
    ],
    relatedTools: [
      "markdown-to-html",
      "meta-tag-generator",
      "url-component-encoder",
    ],
  },
  {
    slug: "invisible-character-checker",
    name: "Invisible Character Checker",
    category: "Content analysis",
    icon: "search",
    description:
      "Find zero-width characters, non-breaking spaces and format controls in page titles or product copy. Locate each type by Unicode code and line position.",
    input: "Paste the exact listing copy",
    feature: "Group repeated characters by code point",
    output: "Counts and positions for review",
    tip: "Review the surrounding word",
    guidance:
      "Paste the original title before retyping it. A hidden separator between two letters can explain why an exact text search misses the word.",
    example:
      "A title copied from a design tool might contain a non-breaking space between two words. The report shows the line and column to inspect.",
    question: "Should I remove every match?",
    answer:
      "Some languages and emoji use joiners intentionally. Examine the surrounding characters before editing the original.",
    followups: [
      {
        question: "Do ordinary spaces or tabs count?",
        answer:
          "The checker targets Unicode format controls and two kinds of non-breaking space. Ordinary spaces, tabs and line endings are excluded.",
      },
      {
        question: "How are positions counted?",
        answer:
          "Lines and columns start at one. Columns count Unicode code points. For each character type the report lists its first five locations and total count.",
      },
    ],
    relatedTools: [
      "word-counter",
      "product-description-seo-grader",
      "serp-preview-meta-tag-generator",
    ],
  },
  {
    slug: "search-console-csv-analyzer",
    feature: "Rows ranked by impressions",
    example:
      "Suppose one query earns 10 clicks from 100 impressions and another earns 10 from 900. The combined CTR is 2%, because the second query accounts for most of the impressions.",
    followups: [
      {
        question: "Which CSV should I paste?",
        answer:
          "Export performance data and choose the Queries or Pages CSV inside the download. Use the English export with Clicks and Impressions columns.",
      },
      {
        question: "How are rows ordered?",
        answer:
          "The report shows the 25 rows with the most impressions. Every supplied row contributes to the totals.",
      },
    ],
    name: "Search Console CSV Analyzer",
    category: "Marketing utilities",
    icon: "campaign",
    description:
      "Analyze an exported Search Console Queries or Pages CSV. See weighted CTR, total clicks and the rows earning the most search impressions.",
    input: "Paste an English Queries or Pages CSV",
    output: "A weighted traffic summary and top rows",
    question: "Why can this differ from the property total?",
    answer:
      "The summary includes only rows present in the export. Omitted queries and active filters can change the totals.",
    tip: "Investigate visible pages",
    guidance:
      "Start with the highest-impression rows. Compare their titles and snippets with what searchers asked for before deciding which page to edit.",
    relatedTools: [
      "organic-ctr-calculator",
      "serp-preview-meta-tag-generator",
      "keyword-list-cleaner",
    ],
  },
  {
    slug: "sitemap-diff",
    feature: "Compare URL sitemaps or sitemap indexes",
    example:
      "If /waitlist disappears and /pricing appears, check whether the waitlist closed or the route changed. The two lists show the change; you decide whether it was intended.",
    followups: [
      {
        question: "Does reordering change the result?",
        answer:
          "Reordering the same locations produces no additions or removals.",
      },
      {
        question: "Does a changed lastmod count as a new URL?",
        answer:
          "The comparison uses locations. A date change alone leaves the URL in the unchanged count.",
      },
    ],
    name: "XML Sitemap Comparison",
    category: "Technical SEO",
    icon: "compare",
    description:
      "Compare two XML sitemap snapshots before a release. List added, removed and unchanged locations so valuable launch pages stay discoverable.",
    input: "Enter the two public sitemap URLs",
    output: "Lists of added and removed URLs",
    question: "Can I compare sitemap indexes?",
    answer:
      "Yes. Compare two indexes to see changes to child sitemap locations. To compare page URLs, use the two URL sitemaps themselves.",
    tip: "Review removals first",
    guidance:
      "After a migration, check every removed high-value URL against the redirect plan. Keep genuinely retired pages out of the new sitemap.",
    relatedTools: [
      "xml-sitemap-checker",
      "xml-sitemap-generator",
      "redirect-map-checker",
    ],
  },
  {
    slug: "redirect-map-checker",
    feature: "Flag redirect chains and loops",
    example:
      "A move from /beta to /app and then from /app to /products creates a two-hop path. Update the /beta rule to go directly to /products.",
    followups: [
      {
        question: "Can I check relative paths?",
        answer:
          "Use absolute HTTP or HTTPS URLs so that rules on different hosts stay distinct.",
      },
      {
        question: "What does a loop mean?",
        answer:
          "Following the supplied rules eventually returns to an address already visited. Change the destination of one of those rules.",
      },
    ],
    name: "Redirect Map Checker",
    category: "Technical SEO",
    icon: "redirect",
    description:
      "Check a proposed redirect map before moving product pages. Find duplicate rules, multi-hop paths and loops in a list of old URLs and their destinations.",
    input: "Paste pairs of absolute addresses",
    output: "A resolution report for every source URL",
    question: "Does it make requests to the old addresses?",
    answer:
      "The tool follows rules inside the supplied list only. Verify the deployed redirects separately after releasing them.",
    tip: "Shorten migration paths",
    guidance:
      "Point each old page directly at its final replacement. Review any loops first because those paths never arrive at a destination.",
    relatedTools: [
      "redirect-generator",
      "sitemap-diff",
      "canonical-tag-generator",
    ],
  },
  {
    slug: "tracking-url-cleaner",
    feature: "Keep page fragments and non-tracking parameters",
    example:
      "A launch link may contain both plan=team and utm_source=newsletter. The clean version should still open the team plan when you use it in an evergreen listing.",
    followups: [
      {
        question: "Can I clean several launch links together?",
        answer:
          "Paste one full address per line. Each cleaned address appears on its own line in the result.",
      },
      {
        question: "Will this remove my page anchor?",
        answer:
          "The fragment stays attached so a link to the pricing or installation section still points there.",
      },
    ],
    name: "Tracking URL Cleaner",
    category: "Marketing utilities",
    icon: "campaign",
    description:
      "Remove campaign tracking from a launch link while keeping the query parameters that select a product, language, or pricing plan.",
    input: "Paste one HTTP URL per line",
    output: "Clean shareable URLs",
    question: "Which parameters are removed?",
    answer:
      "The cleaner removes utm_ parameters, gclid, dclid, gbraid, wbraid, fbclid, msclkid, mc_cid and mc_eid. Other parameters and fragments stay in place.",
    tip: "Check the destination",
    guidance:
      "Open the cleaned link yourself before adding it to a directory. A checkout or signed link can depend on its exact query string.",
    relatedTools: ["utm-builder", "seo-comparison", "word-counter"],
  },
  {
    slug: "url-inspector",
    feature: "See repeated query parameters",
    example:
      "A link to /pricing?plan=team#limits has three distinct parts. The path chooses the page, the query selects a plan, and the fragment points to a section.",
    followups: [
      {
        question: "Does this follow a redirect?",
        answer:
          "It reads the address exactly as supplied. It cannot tell you which redirects are deployed.",
      },
      {
        question: "How are percent escapes shown?",
        answer:
          "Query values are decoded for reading. The reported path preserves the URL representation used by the browser.",
      },
    ],
    name: "URL and Query String Inspector",
    category: "Technical SEO",
    icon: "link",
    description:
      "Break a landing page URL into its host, path, query parameters and fragment. Inspect repeated keys and encoded values before sharing the link.",
    input: "Paste an absolute URL",
    output: "Decoded URL components",
    question: "What happens to repeated keys?",
    answer:
      "Each value gets its own row, preserving the order in the original query string.",
    tip: "Check campaign attribution",
    guidance:
      "Look for a second campaign value added by a link builder. Two different values for the same key can produce ambiguous reports.",
    relatedTools: [
      "seo-audit",
      "xml-sitemap-generator",
      "seo-url-slug-generator",
    ],
  },
  {
    slug: "url-component-encoder",
    feature: "Encode or decode one component",
    example:
      "To pass “design & research” as one campaign value, encode the ampersand. Leaving it literal would start another parameter in the query string.",
    followups: [
      {
        question: "Can I decode international text?",
        answer:
          "Yes. Valid UTF-8 percent sequences decode to their original characters.",
      },
      {
        question: "Why does a plus sign stay a plus?",
        answer:
          "This tool decodes URL components. The separate convention that treats plus as a space applies to form-encoded query values.",
      },
    ],
    name: "URL Component Encoder and Decoder",
    category: "Technical SEO",
    icon: "link",
    description:
      "Encode a search term or campaign value for a query string. Decode an existing value to see the text your landing page will receive.",
    input: "Enter a query value",
    output: "Encoded or decoded text",
    question: "Should I enter a whole URL?",
    answer:
      "Encode one value at a time. Encoding the complete address also escapes the punctuation that separates its host, path and parameters.",
    tip: "Preserve the original phrase",
    guidance:
      "Start with the human-readable campaign name. Encoding an already encoded value changes each percent sign into another escape sequence.",
    relatedTools: [
      "seo-audit",
      "xml-sitemap-generator",
      "seo-url-slug-generator",
    ],
  },
  {
    slug: "canonical-tag-generator",
    feature: "Remove the URL fragment",
    example:
      "For two landing links differing only by a campaign ID, enter the preferred landing URL and put the resulting link element in the document head.",
    followups: [
      {
        question: "Where does the tag belong?",
        answer:
          "Place it inside the HTML head of the page that should reference the preferred version.",
      },
      {
        question: "Will this strip a product variant parameter?",
        answer:
          "Query parameters are preserved. Remove a variant yourself only if it should point to another preferred URL.",
      },
    ],
    name: "Canonical Tag Generator",
    category: "Technical SEO",
    icon: "link",
    description:
      "Generate a canonical link element for a product page. Keep meaningful query parameters and remove the fragment before copying the tag into your HTML.",
    input: "Enter the preferred absolute URL",
    output: "An escaped HTML canonical tag",
    question: "Does the tool choose the preferred URL?",
    answer:
      "You supply the preferred version. Parameters that select a distinct product or language remain in the tag.",
    tip: "Choose the destination first",
    guidance:
      "Use the URL you want visitors to reach from search. Inspect the final page source for conflicting canonical tags after publishing.",
    relatedTools: [
      "seo-audit",
      "xml-sitemap-generator",
      "seo-url-slug-generator",
    ],
  },
  {
    slug: "link-extractor",
    feature: "Group link labels by destination",
    example:
      "A guide can link to /pricing from its first paragraph and again in its footer. Grouping both labels under the same destination makes inconsistent wording easier to spot.",
    followups: [
      {
        question: "How are relative paths displayed?",
        answer:
          "Relative hrefs appear as written so you can review links before choosing the production hostname.",
      },
      {
        question: "Does it follow every link on the page?",
        answer:
          "Only the submitted page is retrieved. The destinations appear as text for your review.",
      },
    ],
    name: "Website Link Extractor",
    category: "Technical SEO",
    icon: "link",
    description:
      "Enter a public page URL to extract its link destinations and anchor text. Copy the deduplicated list and review the labels used for each destination.",
    input: "Enter a public page URL",
    output: "A deduplicated destination list",
    question: "Are the links visited?",
    answer:
      "The extractor reads the public page markup. Relative hrefs remain relative, and the tool makes no requests to check link status.",
    tip: "Review anchor text",
    guidance:
      "Look for important destinations linked only as “here” or through an unlabeled image. Give readers a clue about the destination.",
    relatedTools: [
      "seo-audit",
      "xml-sitemap-generator",
      "seo-url-slug-generator",
    ],
  },
  {
    slug: "heading-outline-checker",
    feature: "Spot skipped heading levels",
    example:
      "A landing page might jump from H1 “Appointment booking” to H3 “Calendar sync.” Check whether a missing section heading would help readers understand that relationship.",
    followups: [
      {
        question: "Does this read visual font sizes?",
        answer:
          "It inspects actual H1–H6 elements. A large paragraph styled as a heading does not appear in the outline.",
      },
      {
        question: "Why check an empty heading?",
        answer:
          "An empty heading can leave a gap when a visitor navigates the page by headings. Inspect the corresponding template.",
      },
    ],
    name: "HTML Heading Outline Checker",
    category: "On-page SEO",
    icon: "description",
    description:
      "Enter a page URL to inspect its H1 through H6 headings. See the heading order, count primary headings and spot skipped levels on a landing page or guide.",
    input: "Enter a public page URL",
    output: "A section-by-section outline",
    question: "Does this see headings added later by JavaScript?",
    answer:
      "The checker reads the HTML returned for the URL. Headings inserted later by JavaScript may be absent.",
    tip: "Read the outline aloud",
    guidance:
      "Check whether the headings alone explain the product, audience and next step. A jump from H2 to H4 is a useful point to review.",
    relatedTools: [
      "seo-audit",
      "product-screenshot-alt-text-generator",
      "product-description-seo-grader",
    ],
  },
  {
    slug: "image-alt-text-checker",
    feature: "Distinguish missing and empty descriptions",
    example:
      'A decorative divider might have alt="" while a booking-calendar screenshot should describe the relevant dates or availability. Review those two cases separately.',
    followups: [
      {
        question: "Does this generate descriptions from pixels?",
        answer:
          "It reads existing HTML attributes. It does not infer the contents of an image.",
      },
      {
        question: "What if my image uses responsive sources?",
        answer:
          "Each img element gets an entry. When src is missing, the tool shows srcset if present.",
      },
    ],
    name: "Image Alt Text Checker",
    category: "On-page SEO",
    icon: "image",
    description:
      "List images and their alt attributes on a public page. Separate missing text from intentional empty alternatives before publishing product screenshots.",
    input: "Enter the page URL containing the images",
    output: "An image-by-image alt inventory",
    question: "Is empty alt text always an error?",
    answer:
      "An empty attribute can be appropriate for decorative artwork. Informative images usually need text explaining what they contribute.",
    tip: "Review screenshots in context",
    guidance:
      "Describe the part of the interface that supports the surrounding copy. Avoid repeating a nearby caption or stuffing product keywords into every image.",
    relatedTools: [
      "seo-audit",
      "product-screenshot-alt-text-generator",
      "product-description-seo-grader",
    ],
  },
  {
    slug: "html-to-text",
    feature: "Exclude scripts and hidden elements",
    example:
      "Enter the URL of a landing page with a hero and feature list. Read the extracted text to see whether someone could identify the product before seeing a screenshot.",
    followups: [
      {
        question: "Will scripts appear in the result?",
        answer:
          "Script, style and template content are skipped during extraction.",
      },
      {
        question: "Can I use the output for a directory description?",
        answer:
          "Yes. Edit it down to the audience, problem and outcome before adding it to your product listing.",
      },
    ],
    name: "HTML to Plain Text Extractor",
    category: "Content analysis",
    icon: "description",
    description:
      "Extract readable copy from a public page URL for an editorial review. Remove tags and script content while retaining useful breaks between sections.",
    input: "Enter a public page URL",
    output: "Plain text ready to edit",
    question: "Does it interpret the stylesheet?",
    answer:
      "It extracts text from markup and skips common non-content elements. Visibility controlled by an external stylesheet cannot be inferred from the source.",
    tip: "Read without the layout",
    guidance:
      "Review the result as a plain document. Navigation, repeated sales copy and missing explanations are often easier to spot without visual hierarchy.",
    relatedTools: [
      "word-counter",
      "keyword-density-checker",
      "product-description-seo-grader",
    ],
  },
  {
    slug: "keyword-list-cleaner",
    feature: "Merge case and spacing variants",
    example:
      "A spreadsheet can contain “booking app”, “Booking App” and the same phrase with extra spaces. Keep one row for that phrase before clustering it with related searches.",
    followups: [
      {
        question: "Is the output alphabetized?",
        answer:
          "It preserves the first occurrence of each phrase and its position in the input.",
      },
      {
        question: "Can I paste comma-separated keywords?",
        answer:
          "Use one phrase per line. Commas inside a line stay part of the phrase.",
      },
    ],
    name: "Keyword List Cleaner",
    category: "Keyword research",
    icon: "keywords",
    description:
      "Clean a keyword export before planning launch content. Trim whitespace, collapse duplicate phrases and keep the first spelling and order of each term.",
    input: "Enter one keyword per line",
    output: "A deduplicated keyword list",
    question: "Does this merge related search terms?",
    answer:
      "Only differences in case and spacing are ignored. Distinct phrases stay separate for your own search-intent review.",
    tip: "Group by customer task",
    guidance:
      "After deduplication, separate purchase queries from support questions. They generally belong on different pages.",
    relatedTools: [
      "startup-keyword-generator",
      "keyword-density-checker",
      "product-description-seo-grader",
    ],
  },
  {
    slug: "markdown-link-extractor",
    feature: "Include inline image destinations",
    example:
      "Before moving a README into a docs site, extract its links and review destinations such as ../installation that may resolve differently in the new directory.",
    followups: [
      {
        question: "Does code that looks like a link get included?",
        answer:
          "Markdown code spans and fenced code blocks are parsed as code and excluded.",
      },
      {
        question: "Are link labels preserved?",
        answer:
          "The output pairs each inline destination with its label or image alternative so you can identify vague text.",
      },
    ],
    name: "Markdown Link Extractor",
    category: "Content analysis",
    icon: "link",
    description:
      "Review links in Markdown guides and product READMEs. Extract destinations and link labels from inline links before publishing documentation for search.",
    input: "Enter a public raw Markdown URL",
    output: "An inline link inventory",
    question: "Are reference definitions included?",
    answer:
      "This tool extracts inline Markdown links, including linked images. Reference-style definitions and raw HTML can be reviewed in the source.",
    tip: "Check descriptive labels",
    guidance:
      "Use the inventory to find links with vague labels or repeated destinations. Review relative paths in the published documentation directory.",
    relatedTools: [
      "word-counter",
      "keyword-density-checker",
      "product-description-seo-grader",
    ],
  },
  {
    slug: "markdown-table-of-contents",
    feature: "Generate anchors for repeated headings",
    example:
      "A README with Installation, Configuration and Usage headings can share one contents list. An H3 under Configuration appears one level deeper than that H2.",
    followups: [
      {
        question: "Does a heading inside a code example create an entry?",
        answer:
          "Fenced code stays outside the document outline, even when it contains lines beginning with a hash.",
      },
      {
        question: "Are my headings rewritten?",
        answer:
          "The original Markdown stays untouched. Copy the generated list into the document where it belongs.",
      },
    ],
    name: "Markdown Contents Generator",
    category: "Content analysis",
    icon: "description",
    description:
      "Build a linked table of contents from Markdown headings for a product README, changelog or founder guide. Copy a nested list into your document.",
    input: "Enter a raw Markdown document URL",
    output: "A nested list of section links",
    question: "What happens to duplicate headings?",
    answer:
      "Repeated anchors receive numeric suffixes. Markdown platforms vary, so verify the fragments in the published page.",
    tip: "Keep navigation compact",
    guidance:
      "A useful contents list lets people jump straight to setup, pricing or migration. Rename generic headings so the destination makes sense on its own.",
    relatedTools: [
      "word-counter",
      "keyword-density-checker",
      "product-description-seo-grader",
    ],
  },
  {
    slug: "json-ld-inspector",
    feature: "Identify invalid JSON blocks",
    example:
      "A launch page can describe both an Organization and a SoftwareApplication in one graph. Inspect both identifiers before connecting the publisher to the application.",
    followups: [
      {
        question: "Can it read an @graph array?",
        answer:
          "Yes. The inspector walks nested objects and arrays and lists entities that carry a type.",
      },
      {
        question: "Can I inspect more than one script?",
        answer:
          "Submit the page URL. Each JSON-LD script in its HTML gets a separate syntax result.",
      },
    ],
    name: "JSON-LD Schema Inspector",
    category: "Structured data",
    icon: "schema",
    description:
      "Inspect JSON-LD from a product page or a standalone JSON document. Find entity types, entity identifiers and syntax errors before publishing structured data.",
    input: "Enter a public page or JSON-LD URL",
    output: "A structured entity inventory",
    question: "Does a successful parse guarantee a rich result?",
    answer:
      "A readable JSON document can still omit required properties or describe something absent from the page. Review each entity against its visible content.",
    tip: "Review connected entities",
    guidance:
      "Use stable identifiers when the same organization, application or author appears in several blocks. Check the entity types as well as the syntax.",
    relatedTools: [
      "schema-markup-generator",
      "software-application-schema-generator",
      "startup-faq-schema-generator",
    ],
  },
  {
    slug: "xml-sitemap-checker",
    feature: "Find duplicate and invalid locations",
    example:
      "A sitemap may accidentally list an old slug twice while the new product page is missing. Review duplicates here, then compare the list against your published routes.",
    followups: [
      {
        question: "Can I check a sitemap index?",
        answer:
          "Yes. The checker expects sitemap entries beneath sitemapindex and URL entries beneath urlset.",
      },
      {
        question: "Why does an ampersand break my XML?",
        answer:
          "An ampersand in a query string needs XML escaping in the document. Use &amp; inside the loc value.",
      },
    ],
    name: "XML Sitemap Checker",
    category: "Technical SEO",
    icon: "sitemap",
    description:
      "Check a public XML sitemap or sitemap index. Inspect URL entries, find duplicate locations and flag missing or non-HTTP destinations before publishing it.",
    input: "Enter a public sitemap URL",
    output: "A sitemap validation report",
    question: "Does the checker verify live index status?",
    answer:
      "It validates the supplied XML structure and locations. Search engine crawl and index status require separate evidence.",
    tip: "Inspect the listed URLs",
    guidance:
      "Review duplicate entries and links to discarded variants. A sitemap is most useful when it describes the preferred public pages.",
    relatedTools: [
      "xml-sitemap-generator",
      "canonical-tag-generator",
      "robots-txt-ai-crawler-generator",
    ],
  },
  {
    slug: "organic-ctr-calculator",
    feature: "Compare clicks against impressions",
    example:
      "A page with 240 clicks and 12,000 impressions has a 2% CTR. Compare that figure with the same page and query group in an earlier period.",
    followups: [
      {
        question: "Can impressions be zero?",
        answer:
          "CTR has no defined value without impressions. Choose a period with at least one impression.",
      },
      {
        question: "Why use clicks instead of sessions?",
        answer:
          "CTR describes what happened in search results. Sessions come from a different measurement system on the destination site.",
      },
    ],
    name: "Organic CTR Calculator",
    category: "Marketing utilities",
    icon: "campaign",
    description:
      "Calculate organic click-through rate from search impressions and clicks. Use matching Search Console date ranges and filters to compare landing pages.",
    input: "Enter clicks and impressions",
    output: "Organic click-through rate",
    question: "Which numbers belong together?",
    answer:
      "Use clicks and impressions for the same query, page and date range. Page and site totals can answer different questions.",
    tip: "Compare like with like",
    guidance:
      "Break results down by device and query before comparing titles. A change in the mix of impressions can move the overall rate.",
    relatedTools: ["utm-builder", "seo-comparison", "word-counter"],
  },
  {
    slug: "landing-page-conversion-rate",
    feature: "See the counts behind the percentage",
    example:
      "A product page that received 850 visits and converted 34 of them has a 4% conversion rate. Record the conversion definition alongside the number.",
    followups: [
      {
        question: "What should count as a converted visit?",
        answer:
          "Choose one goal such as a completed signup, then count each visit that reached it once.",
      },
      {
        question: "How should I compare campaigns?",
        answer:
          "Filter visits to the same goal, attribution rules and time window before comparing their rates.",
      },
    ],
    name: "Landing Page Conversion Calculator",
    category: "Marketing utilities",
    icon: "campaign",
    description:
      "Measure how often organic visits lead to a signup or submission. Calculate the conversion rate for one landing page using your own completed visit counts.",
    input: "Enter converted visits and total visits",
    output: "Landing page conversion rate",
    question: "Can I use total conversion events?",
    answer:
      "Count visits with at least one conversion if the denominator is visits. Counting repeat events can inflate the result.",
    tip: "Choose one outcome",
    guidance:
      "Compare the same goal and attribution window across pages. Signup, activation and paid conversion each describe a different step.",
    relatedTools: ["utm-builder", "seo-comparison", "word-counter"],
  },
  {
    slug: "responsive-srcset-generator",
    feature: "Sort image candidates by width",
    example:
      "If a product screenshot exists at 480 and 960 pixels wide, supply those two URLs and widths. The browser can then choose an appropriate source for its layout.",
    followups: [
      {
        question: "Can two files use the same width descriptor?",
        answer:
          "Give every source its actual, unique pixel width. Duplicate descriptors make the choice ambiguous.",
      },
      {
        question: "Does this generate the sizes attribute?",
        answer:
          "The tool generates srcset. Add a sizes attribute that reflects your own layout and breakpoints.",
      },
    ],
    name: "Responsive Image Srcset Generator",
    category: "On-page SEO",
    icon: "image",
    description:
      "Build a width-based srcset for product screenshots and landing page images. Supply the actual image URLs and pixel widths to generate copy-ready markup.",
    input: "Enter a width and URL on each line",
    output: "A width-based srcset attribute",
    question: "Does this create the image files?",
    answer:
      "The generator writes markup for the URLs and sizes you provide. Export each image at its declared intrinsic width before publishing.",
    tip: "Match the layout",
    guidance:
      "Pair the generated attribute with a sizes value describing the space the image occupies. Keep a normal src and appropriate alt text on the image.",
    relatedTools: [
      "seo-audit",
      "product-screenshot-alt-text-generator",
      "product-description-seo-grader",
    ],
  },
  {
    slug: "social-meta-inspector",
    feature: "Flag missing and repeated tags",
    example:
      "A layout and a product route can both emit og:title. Inspect both values and keep the page-specific title in the final rendered head.",
    followups: [
      {
        question: "Which tags are collected?",
        answer:
          "The report collects og: and twitter: metadata and checks for common title, description, image, URL and card fields.",
      },
      {
        question: "Does a missing X-specific title always break sharing?",
        answer:
          "Some platforms fall back to Open Graph metadata. Review the core fields and confirm the card after publishing.",
      },
    ],
    name: "Social Meta Tag Checker",
    category: "Search appearance",
    icon: "share",
    description:
      "Inspect Open Graph and X card metadata from a public page URL. Find repeated tags, missing share fields and the image address declared for your launch link.",
    input: "Enter a public page URL",
    output: "A social metadata inventory",
    question: "Will opening a report fetch the social image?",
    answer:
      "Image addresses appear as text. The checker does not request previews, follow links or refresh platform caches.",
    tip: "Compare the preview with the page",
    guidance:
      "Look for an old launch headline or a default site image. Social platforms may keep a cached card after you update the tags.",
    relatedTools: [
      "open-graph-social-preview-generator",
      "serp-preview-meta-tag-generator",
      "meta-tag-generator",
    ],
  },
  {
    slug: "hreflang-checker",
    feature: "Check for an x-default alternate",
    example:
      "An English product page might link to de and en variants plus an x-default chooser. A repeated de entry is a reason to inspect the template generating those links.",
    followups: [
      {
        question: "Can relative destinations be checked?",
        answer:
          "The report flags alternate links that do not contain an absolute HTTP or HTTPS destination.",
      },
      {
        question: "Is x-default mandatory?",
        answer:
          "It is optional. The report shows whether the source includes a fallback so you can compare it with your language-routing design.",
      },
    ],
    name: "Hreflang Tag Checker",
    category: "Technical SEO",
    icon: "globe",
    description:
      "Enter a public URL to review its alternate-language links. See each locale and destination, spot repeated codes and check for an optional x-default entry.",
    input: "Enter a public localized page URL",
    output: "A language destination report",
    question: "Does it verify reciprocal links?",
    answer:
      "This report covers one document. Inspect the source of the destination pages separately to confirm that they link back.",
    tip: "Review regional variants",
    guidance:
      "Check that each language and region points to its intended public page. Use a generic language alternate when that version serves several markets.",
    relatedTools: [
      "hreflang-generator",
      "canonical-tag-generator",
      "xml-sitemap-checker",
    ],
  },
  {
    slug: "image-format-converter",
    name: "Image Format Converter",
    category: "On-page SEO",
    icon: "image",
    description:
      "Convert launch images between PNG, JPEG and WebP. Preserve the original pixel dimensions, preview transparency and compare the exported file size.",
    input: "Choose a JPEG, PNG or WebP",
    feature: "Set quality for JPEG and WebP",
    output: "A download in the selected format",
    question: "Which format should I use for a transparent logo?",
    answer:
      "PNG preserves transparency and sharp edges. WebP can also retain transparency when you need a smaller asset.",
    followups: [
      {
        question: "What happens to transparency in JPEG?",
        answer:
          "The converter places the image on a white background before exporting it as JPEG.",
      },
      {
        question: "Does conversion change the dimensions?",
        answer:
          "Conversion preserves the source dimensions. Use the image resizer when you need a different pixel size.",
      },
    ],
    tip: "Choose the format for the placement",
    guidance:
      "Compare fine text in a product screenshot at its displayed size. Try JPEG or WebP for photographic artwork and PNG for crisp graphics.",
    example:
      "Convert a WebP screenshot to PNG when a product directory accepts only PNG. Check the exported dimensions before submitting the listing.",
    relatedTools: [
      "web-image-optimizer",
      "landing-image-resizer",
      "favicon-png-generator",
    ],
  },
  {
    slug: "image-cropper",
    name: "Image Cropper",
    category: "Marketing utilities",
    icon: "image",
    description:
      "Crop product screenshots and launch artwork to square, portrait or widescreen proportions. Position the subject in a live preview and download the PNG.",
    input: "Choose an image and aspect ratio",
    feature: "Adjust framing in the live preview",
    output: "A cropped PNG at source resolution",
    question: "Will the crop stretch my image?",
    answer:
      "The crop keeps the source proportions and removes pixels beyond the selected frame. Output dimensions round to whole pixels.",
    followups: [
      {
        question: "How do I keep the subject in frame?",
        answer:
          "Move the crop position slider. It shifts the image along whichever side extends beyond the frame.",
      },
      {
        question: "Can I set the final width?",
        answer:
          "Use the image resizer after cropping to export a specific pixel width or height.",
      },
    ],
    tip: "Check the product at thumbnail size",
    guidance:
      "Leave a little room around interface labels and logos. A tight crop that works on a large screen may cut useful context from a small listing thumbnail.",
    example:
      "Crop a wide dashboard to a square by moving the frame toward the chart you want to feature. The export keeps the full available height.",
    relatedTools: [
      "landing-image-resizer",
      "open-graph-image-maker",
      "image-format-converter",
    ],
  },
  {
    slug: "web-image-optimizer",
    feature: "Compare original and export sizes",
    example:
      "Export a dashboard screenshot at 80% quality. Compare the output size and inspect its smallest labels before replacing the source on your landing page.",
    followups: [
      {
        question: "Does this resize the image?",
        answer:
          "The optimizer keeps the original dimensions. Use the resizer if you also need fewer pixels.",
      },
      {
        question: "Can I use a transparent PNG?",
        answer:
          "Choose WebP to preserve transparent areas. JPEG fills those areas with white.",
      },
    ],
    name: "Web Image Compressor",
    category: "On-page SEO",
    icon: "image",
    description:
      "Compress a screenshot or hero image to WebP or JPEG. Adjust export quality, preview the result and compare file sizes before downloading.",
    input: "Choose a PNG, JPEG or WebP image",
    output: "A compressed WebP or JPEG download",
    question: "Will every export be smaller?",
    answer:
      "Already optimized files can grow. Compare the original and exported byte counts and keep the version that looks best at the required size.",
    tip: "Inspect fine details",
    guidance:
      "Look at small interface text and gradients before publishing. Lower quality until you see visible artifacts, then raise it slightly.",
    relatedTools: [
      "landing-image-resizer",
      "responsive-srcset-generator",
      "image-alt-text-checker",
    ],
  },
  {
    slug: "landing-image-resizer",
    feature: "Preserve image proportions",
    example:
      "A 2400 × 1600 screenshot resized to 1200 pixels wide should export at 1200 × 800. Check the displayed dimensions before using it in a responsive image set.",
    followups: [
      {
        question: "Which format is downloaded?",
        answer:
          "The resizer produces PNG. For a smaller WebP or JPEG asset, run the resized PNG through the image compressor.",
      },
      {
        question: "Can I resize by height or percentage?",
        answer:
          "Choose Width or Height for a pixel target, or Percentage to scale both dimensions. At 50%, each side is half its original length.",
      },
    ],
    name: "Website Image Resizer",
    category: "On-page SEO",
    icon: "image",
    description:
      "Resize a landing page image by width, height or percentage while keeping its proportions. Preview the dimensions and download the resized PNG.",
    input: "Set a width, height or percentage",
    output: "A proportional resized PNG",
    question: "Does resizing change the aspect ratio?",
    answer:
      "Both sides scale together. The other dimension is rounded to the nearest whole pixel.",
    tip: "Start with the largest source",
    guidance:
      "Downscale from a clean original and avoid enlarging small screenshots. Include image dimensions in your markup to reserve layout space.",
    relatedTools: [
      "web-image-optimizer",
      "responsive-srcset-generator",
      "open-graph-image-maker",
    ],
  },
  {
    slug: "open-graph-image-maker",
    feature: "Preview the 1200 × 630 crop",
    example:
      "A portrait screenshot may lose its top or bottom in a wide share card. Move the crop until the important part of the interface fits the visible preview.",
    followups: [
      {
        question: "What is the export size?",
        answer:
          "The PNG is 1200 × 630 pixels regardless of the original aspect ratio.",
      },
      {
        question: "Does the crop stretch my screenshot?",
        answer:
          "The image scales proportionally to cover the frame. The crop control adjusts which portion of the excess dimension is visible.",
      },
    ],
    name: "Open Graph Image Maker",
    category: "Search appearance",
    icon: "share",
    description:
      "Create a 1200 by 630 social preview image from a product screenshot. Set the crop position and export a PNG ready for your launch page's og:image.",
    input: "Choose an image and adjust the crop",
    output: "A 1200 × 630 social card",
    question: "Where does the exported file go?",
    answer:
      "Download the PNG, publish it with your own assets, then use its public URL in the Open Graph generator.",
    tip: "Keep the subject in frame",
    guidance:
      "Inspect the preview for cut-off text or controls. Keep the product name and the most important visual away from the edges.",
    relatedTools: [
      "open-graph-social-preview-generator",
      "social-meta-inspector",
      "web-image-optimizer",
    ],
  },
  {
    slug: "favicon-png-generator",
    feature: "Keep transparent padding around wide logos",
    example:
      "A wide wordmark may become unreadable inside a 32-pixel square. Try a standalone product symbol and inspect the downloaded icon at its intended small size.",
    followups: [
      {
        question: "Which icon sizes are available?",
        answer: "Choose 16, 32, 48, 96, 192 or 512 pixels square.",
      },
      {
        question: "Does this output an ICO file?",
        answer:
          'The export is PNG. Reference its URL and image/png type in a link element with rel="icon".',
      },
    ],
    name: "Favicon PNG Generator",
    category: "Search appearance",
    icon: "image",
    description:
      "Turn your logo into a square PNG favicon. Fit the complete mark inside a transparent canvas and export the size you need for your launch website.",
    input: "Choose a logo and square size",
    output: "A downloadable square favicon",
    question: "Is the logo cropped?",
    answer:
      "The tool contains the complete logo inside the square output. Extra space stays transparent around non-square originals.",
    tip: "Check the smallest version",
    guidance:
      "View your icon at its actual size before deployment. Thin strokes and wordmarks often disappear in a small browser tab.",
    relatedTools: ["web-image-optimizer", "landing-image-resizer", "seo-audit"],
  },
]
export const localToolPages: FreeToolDefinition[] = tools.map(
  ({
    input,
    feature,
    output,
    question,
    answer,
    tip,
    guidance,
    example,
    followups,
    ...tool
  }) => ({
    ...tool,
    shortName: tool.name,
    metaDescription: tool.description,
    resultLabel: output,
    features: [input, feature, output],
    guide: [
      { title: tip, body: guidance },
      { title: "Worked example", body: example },
    ],
    faqs: [{ question, answer }, ...followups],
  }),
)
