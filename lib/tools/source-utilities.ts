import {
  searchConsoleSummary,
  sitemapDiff,
  redirectMap,
} from "./search-exports"
import { markdownLinks, markdownContents } from "./markdown-utilities"
import { escapeHtmlAttribute } from "./generators"
import { htmlSource, publicWebAddress, webAddress } from "./local-source"
import type { SOURCE_TOOL_SLUGS } from "./types"

export type SourceSlug = (typeof SOURCE_TOOL_SLUGS)[number]
type SourceTool = {
  label: string
  resultTitle: string
  example: string
  option?: { label: string; choices: readonly string[] }
  preserveWhitespace?: boolean
  download?: { filename: string; mimeType: string }
  documentType?: "html" | "xml" | "markdown" | "schema"
  secondText?: { label: string; example: string }
  fields?: readonly [string, string]
  run: (
    source: string,
    option: string,
    sourceUrl?: string,
  ) => string | Promise<string>
}

export function usesMultilineSource(slug: SourceSlug) {
  const tool = sourceUtilities[slug]
  return (
    !tool.fields &&
    !tool.documentType &&
    ![
      "url-inspector",
      "canonical-tag-generator",
      "url-component-encoder",
    ].includes(slug)
  )
}

function lines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}
function numbered(items: string[], empty: string) {
  return items.length ? items.join("\n") : empty
}
const sampleUrl =
  "https://example.com/apps/calendar?plan=team&utm_source=directory&utm_medium=referral#pricing"

function rate(source: string, denominator: string, name: string) {
  const numerator = Number(source),
    total = Number(denominator)
  if (
    !source.trim() ||
    !denominator.trim() ||
    !Number.isSafeInteger(numerator) ||
    !Number.isSafeInteger(total) ||
    numerator < 0 ||
    total <= 0 ||
    numerator > total
  )
    throw new Error(
      "Enter whole counts. The total must be positive and at least as large as the first count.",
    )
  return `${new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 4 }).format(numerator / total)} ${name}\n${numerator.toLocaleString()} of ${total.toLocaleString()}`
}
function inspectSchema(source: string) {
  const blocks = source.startsWith("<")
    ? Array.from(
        htmlSource(source).querySelectorAll(
          'script[type="application/ld+json" i]',
        ),
        (s) => s.textContent ?? "",
      )
    : [source]
  if (!blocks.length) return "No JSON-LD script blocks were found on this page."
  return blocks
    .map((block, index) => {
      try {
        const value: unknown = JSON.parse(block)
        if (value === null || typeof value !== "object")
          throw new Error("Expected an object or an array.")
        const entities: string[] = []
        const pending: unknown[] = [value]
        while (pending.length) {
          const node = pending.pop()
          if (!node || typeof node !== "object") continue
          if (Array.isArray(node)) {
            for (let i = node.length - 1; i >= 0; i--) pending.push(node[i])
            continue
          }
          const obj = node as Record<string, unknown>
          const types = Array.isArray(obj["@type"])
            ? obj["@type"]
            : [obj["@type"]]
          if (types.some((t) => typeof t === "string"))
            entities.push(
              [
                types.filter((t) => typeof t === "string").join(", "),
                obj["@id"],
                obj.name,
              ]
                .filter((s) => typeof s === "string")
                .join(" · "),
            )
          for (const [key, v] of Object.entries(obj).reverse())
            if (key !== "@context") pending.push(v)
        }
        return `Block ${index + 1} · valid JSON\n${numbered(entities, "No typed entities found.")}`
      } catch (e) {
        return `Block ${index + 1} · invalid\n${e instanceof Error ? e.message : "Invalid JSON"}`
      }
    })
    .join("\n\n")
}
function checkSitemap(source: string, sourceUrl?: string) {
  if (/<!DOCTYPE/i.test(source))
    throw new Error("Supply a sitemap with no document type declaration.")
  const doc = new DOMParser().parseFromString(source, "application/xml")
  if (doc.querySelector("parsererror"))
    throw new Error(
      "The sitemap XML is malformed. Check nesting and escape ampersands in URLs.",
    )
  const root = doc.documentElement
  if (!["urlset", "sitemapindex"].includes(root.localName))
    throw new Error("Expected a urlset or sitemapindex root element.")
  const seen = new Set<string>(),
    issues: string[] = []
  if (root.namespaceURI !== "http://www.sitemaps.org/schemas/sitemap/0.9")
    issues.push("Check the sitemap protocol namespace.")
  const child = root.localName === "urlset" ? "url" : "sitemap"
  let count = 0
  for (const el of root.children) {
    if (el.localName !== child) {
      issues.push(`Unexpected element: ${el.localName}`)
      continue
    }
    count++
    const locs = Array.from(el.children).filter((c) => c.localName === "loc")
    const loc = locs[0]?.textContent?.trim() ?? ""
    if (locs.length !== 1) issues.push(`Entry ${count} needs exactly one loc.`)
    try {
      const parsed = webAddress(loc)
      const key = parsed.href
      if (sourceUrl && parsed.host !== webAddress(sourceUrl).host)
        issues.push(`Entry ${count}: location is on a different host: ${loc}`)
      if (seen.has(key)) issues.push(`Duplicate: ${loc}`)
      seen.add(key)
    } catch {
      issues.push(`Entry ${count}: invalid location ${loc}`)
    }
  }
  if (!count) issues.push("No entries found.")
  return [
    `${root.localName} · ${count} entries · ${seen.size} unique HTTP locations`,
    numbered(issues, "No location issues found."),
  ].join("\n\n")
}

export const sourceUtilities: Record<SourceSlug, SourceTool> = {
  "markdown-to-html": {
    label: "Markdown draft",
    example:
      "## Getting started\n\nInstall the app and **create your first project**.",
    resultTitle: "HTML fragment",
    preserveWhitespace: true,
    download: {
      filename: "launch-copy.html",
      mimeType: "text/html;charset=utf-8",
    },
    run: async (source) => (await import("micromark")).micromark(source),
  },
  "html-entity-converter": {
    label: "Text",
    example: "Calendar & scheduling",
    resultTitle: "Converted text",
    preserveWhitespace: true,
    option: { label: "Conversion", choices: ["Encode", "Decode"] },
    run: async (source, mode) =>
      mode === "Decode"
        ? (await import("entities")).decodeHTML(source)
        : escapeHtmlAttribute(source),
  },
  "invisible-character-checker": {
    label: "Title or listing copy",
    example: "Paste the exact text from your listing",
    resultTitle: "Character inspection",
    preserveWhitespace: true,
    run: async (source) =>
      (await import("./launch-copy")).inspectInvisibleCharacters(source),
  },
  "search-console-csv-analyzer": {
    resultTitle: "Search traffic summary",
    label: "Search Console CSV",
    example:
      "Top queries,Clicks,Impressions\nbooking app,25,1000\ncalendar for tutors,5,40",
    run: searchConsoleSummary,
  },
  "sitemap-diff": {
    resultTitle: "Sitemap changes",
    documentType: "xml",
    label: "Previous sitemap URL",
    example: "https://example.com/sitemap.xml",
    secondText: {
      label: "Current sitemap URL",
      example: "https://example.com/new-sitemap.xml",
    },
    run: sitemapDiff,
  },
  "redirect-map-checker": {
    resultTitle: "Redirect paths",
    label: "Old and new URLs, one pair per line",
    example:
      "https://example.com/app https://example.com/apps\nhttps://example.com/apps https://example.com/products",
    run: redirectMap,
  },
  "tracking-url-cleaner": {
    resultTitle: "Clean URLs",
    label: "URLs, one per line",
    example: sampleUrl,
    run: (source) =>
      lines(source)
        .map((line) => {
          const url = publicWebAddress(line)
          // Preserve the original encoding of every retained parameter (including signed values).
          const pairs = url.search
            .slice(1)
            .split("&")
            .filter((pair) => {
              const key = new URLSearchParams(pair).keys().next().value ?? ""
              return !/^(?:utm_.*|gclid|dclid|gbraid|wbraid|fbclid|msclkid|mc_cid|mc_eid)$/i.test(
                key,
              )
            })
          url.search = pairs.join("&")
          return url.href
        })
        .join("\n"),
  },
  "url-inspector": {
    resultTitle: "URL components",
    label: "Page URL",
    example: sampleUrl,
    run: (source) => {
      const url = webAddress(source)
      return [
        `Protocol: ${url.protocol}`,
        `Host: ${url.host}`,
        `Path: ${url.pathname}`,
        `Fragment: ${url.hash || "None"}`,
        "",
        "Query parameters",
        numbered(
          Array.from(url.searchParams, ([k, v]) => `${k} = ${v}`),
          "None",
        ),
      ].join("\n")
    },
  },
  "url-component-encoder": {
    preserveWhitespace: true,
    resultTitle: "Converted value",
    label: "Component value",
    example: "studio & design/launch",
    option: { label: "Operation", choices: ["Encode", "Decode"] },
    run: (s, mode) => {
      try {
        return mode === "Decode" ? decodeURIComponent(s) : encodeURIComponent(s)
      } catch {
        throw new Error("The value contains an invalid encoding sequence.")
      }
    },
  },
  "canonical-tag-generator": {
    resultTitle: "Canonical link tag",
    label: "Preferred page URL",
    example: "https://example.com/apps/calendar#features",
    run: (s) => {
      const u = webAddress(s)
      if (u.username || u.password)
        throw new Error("Remove credentials from the canonical URL.")
      u.hash = ""
      return `<link rel="canonical" href="${escapeHtmlAttribute(u.href)}">`
    },
  },
  "link-extractor": {
    resultTitle: "Link destinations and labels",
    documentType: "html",
    label: "Page URL",
    example: "https://example.com/product",
    run: (s) => {
      const anchors = Array.from(htmlSource(s).querySelectorAll("a[href]"))
      const links = anchors.flatMap((a) => {
        const h = a.getAttribute("href")?.trim()
        return h && !/^(?:javascript|data):/i.test(h)
          ? [
              [
                h,
                a.textContent?.trim() ||
                  a.querySelector("img")?.alt ||
                  "(no label)",
              ] as const,
            ]
          : []
      })
      const map = new Map<string, Set<string>>()
      for (const [href, label] of links) {
        const labels = map.get(href) ?? new Set<string>()
        if (label) labels.add(label)
        map.set(href, labels)
      }
      return numbered(
        Array.from(map, ([href, labels]) => [href, ...labels].join(" · ")),
        "No links found.",
      )
    },
  },
  "heading-outline-checker": {
    resultTitle: "Page heading outline",
    documentType: "html",
    label: "Page URL",
    example: "https://example.com/product",
    run: (s) => {
      const hs = Array.from(htmlSource(s).querySelectorAll("h1,h2,h3,h4,h5,h6"))
      let prev = 0
      return [
        `${hs.filter((h) => h.tagName === "H1").length} H1 headings`,
        ...hs.map((h) => {
          const n = Number(h.tagName[1])
          const skipped = prev && n > prev + 1
          prev = n
          return `${"  ".repeat(n - 1)}${h.tagName}  ${h.textContent?.trim() || "(empty)"}${skipped ? " · skipped level" : ""}`
        }),
      ].join("\n")
    },
  },
  "image-alt-text-checker": {
    resultTitle: "Image descriptions",
    documentType: "html",
    label: "Page URL",
    example: "https://example.com/product",
    run: (s) =>
      numbered(
        Array.from(
          htmlSource(s).querySelectorAll("img"),
          (img) =>
            `${img.getAttribute("src") || img.getAttribute("srcset") || "(no source)"} · ${!img.hasAttribute("alt") ? "Missing alt" : img.alt.trim() || "Empty alt (review context)"}`,
        ),
        "No images found.",
      ),
  },
  "html-to-text": {
    resultTitle: "Extracted page text",
    documentType: "html",
    label: "Page URL",
    example: "https://example.com/product",
    run: (s) => {
      const doc = htmlSource(s)
      doc
        .querySelectorAll(
          "script,style,template,head,title,svg,noscript,[hidden]",
        )
        .forEach((el) => el.remove())
      doc
        .querySelectorAll(
          "br,p,div,li,section,article,h1,h2,h3,h4,h5,h6,tr,nav a,header a,footer a,button",
        )
        .forEach((el) => {
          el.before("\n")
          el.after("\n")
        })
      return (
        lines(doc.textContent ?? "")
          .map((line) => line.replace(/\s+/g, " "))
          .join("\n") || "No readable text found."
      )
    },
  },
  "keyword-list-cleaner": {
    resultTitle: "Unique keywords",
    label: "Keywords, one per line",
    example: "booking app\nBooking   App\ncalendar for tutors",
    run: (s) => {
      const seen = new Set<string>()
      return lines(s)
        .map((l) => l.replace(/\s+/g, " "))
        .filter((l) => {
          const key = l.toLowerCase()
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })
        .join("\n")
    },
  },
  "markdown-link-extractor": {
    resultTitle: "Markdown links",
    documentType: "markdown",
    label: "Raw Markdown URL",
    example: "https://example.com/README.md",
    run: markdownLinks,
  },
  "markdown-table-of-contents": {
    resultTitle: "Markdown table of contents",
    documentType: "markdown",
    label: "Raw Markdown URL",
    example: "https://example.com/README.md",
    run: markdownContents,
  },
  "json-ld-inspector": {
    resultTitle: "Structured data found",
    documentType: "schema",
    label: "Page or JSON-LD URL",
    example: "https://example.com/product",
    run: inspectSchema,
  },
  "xml-sitemap-checker": {
    resultTitle: "Sitemap checks",
    documentType: "xml",
    label: "Sitemap URL",
    example: "https://example.com/sitemap.xml",
    run: (source, _option, sourceUrl) => checkSitemap(source, sourceUrl),
  },
  "organic-ctr-calculator": {
    resultTitle: "Organic click-through rate",
    label: "Clicks",
    fields: ["Clicks", "Impressions"],
    example: "240\n12000",
    run: (s, o) => rate(s, o, "click-through rate"),
  },
  "landing-page-conversion-rate": {
    resultTitle: "Landing page conversion rate",
    label: "Converted visits",
    fields: ["Converted visits", "Total visits"],
    example: "34\n850",
    run: (s, o) => rate(s, o, "conversion rate"),
  },
  "responsive-srcset-generator": {
    resultTitle: "Responsive image markup",
    label: "Width in pixels followed by an image URL",
    example:
      "480 https://example.com/small.webp\n960 https://example.com/large.webp",
    run: (s) => {
      const widths = new Set<number>()
      const rows = lines(s).map((line) => {
        const m = /^(\d+)\s+(\S+)$/.exec(line)
        if (
          !m ||
          !Number.isSafeInteger(Number(m[1])) ||
          Number(m[1]) <= 0 ||
          widths.has(Number(m[1]))
        )
          throw new Error(
            "Give each image a unique positive width followed by a URL.",
          )
        widths.add(Number(m[1]))
        const url = webAddress(m[2])
        return { width: Number(m[1]), url: url.href }
      })
      return `srcset="${rows
        .sort((a, b) => a.width - b.width)
        .map((x) => `${escapeHtmlAttribute(x.url)} ${x.width}w`)
        .join(",\n        ")}"`
    },
  },
  "social-meta-inspector": {
    resultTitle: "Social sharing tags",
    documentType: "html",
    label: "Page URL",
    example: "https://example.com/product",
    run: (s) => {
      const seen = new Set<string>()
      const populated = new Set<string>()
      const found = Array.from(htmlSource(s).querySelectorAll("meta")).flatMap(
        (m) => {
          const key = (m.getAttribute("property") || m.name || "")
            .trim()
            .toLowerCase()
          if (!/^(?:og|twitter):/.test(key)) return []
          const repeated = seen.has(key)
          seen.add(key)
          const content = m.getAttribute("content")?.trim() ?? ""
          if (content) populated.add(key)
          return [
            `${key} = ${content || "(empty)"}${repeated ? " (repeated)" : ""}`,
          ]
        },
      )
      const missing = [
        "og:title",
        "og:description",
        "og:image",
        "og:url",
        "twitter:card",
      ].filter((k) => !populated.has(k))
      return [
        missing.length
          ? `Missing: ${missing.join(", ")}`
          : "All core fields present.",
        numbered(found, "No social tags found."),
      ].join("\n\n")
    },
  },
  "hreflang-checker": {
    resultTitle: "Language alternates",
    documentType: "html",
    label: "Page URL",
    example: "https://example.com/product",
    run: (s) => {
      const seen = new Set<string>()
      const rows = Array.from(
        htmlSource(s).querySelectorAll('link[rel~="alternate" i][hreflang]'),
        (l) => {
          const lang = (l.getAttribute("hreflang") ?? "").trim().toLowerCase()
          const href = l.getAttribute("href") ?? ""
          const notes: string[] = []
          if (seen.has(lang)) notes.push("repeated locale")
          seen.add(lang)
          if (lang !== "x-default") {
            try {
              Intl.getCanonicalLocales(lang)
            } catch {
              notes.push("invalid language tag")
            }
          }
          try {
            webAddress(href)
          } catch {
            notes.push("expected absolute URL")
          }
          return [lang || "(blank)", href || "(no href)", ...notes].join(" · ")
        },
      )
      return [
        numbered(rows, "No hreflang links found."),
        `Optional x-default: ${seen.has("x-default") ? "present" : "absent"}`,
      ].join("\n\n")
    },
  },
}
