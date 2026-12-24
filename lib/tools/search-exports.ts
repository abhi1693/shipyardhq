import { webAddress } from "./local-source"

// Search Console exports quote fields containing commas, quotes or line breaks.
function csvRows(source: string) {
  const rows: string[][] = []
  let fields: string[] = [],
    field = "",
    quoted = false
  for (let index = 0; index < source.length; index++) {
    const c = source[index]
    if (c === '"') {
      if (quoted && source[index + 1] === '"') {
        field += '"'
        index++
      } else quoted = !quoted
    } else if (c === "," && !quoted) {
      fields.push(field)
      field = ""
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && source[index + 1] === "\n") index++
      fields.push(field)
      rows.push(fields)
      fields = []
      field = ""
    } else field += c
  }
  if (quoted) throw new Error("A CSV cell contains an unclosed quotation mark.")
  fields.push(field)
  rows.push(fields)
  return rows.filter((row) => row.some((value) => value.trim()))
}

export function searchConsoleSummary(source: string) {
  const [header, ...rows] = csvRows(source)
  const names = header?.map((name) => name.trim().toLowerCase()) ?? []
  const clickIndex = names.indexOf("clicks"),
    impressionIndex = names.indexOf("impressions")
  const nameIndex = names.findIndex((name) =>
    ["top queries", "top pages", "query", "page", "queries", "pages"].includes(
      name,
    ),
  )
  if (Math.min(clickIndex, impressionIndex, nameIndex) < 0 || !rows.length)
    throw new Error(
      "Use a Queries or Pages CSV export with English column headers, Clicks, Impressions and at least one row.",
    )
  const entries = rows.map((row, i) => {
    function count(index: number) {
      const raw = row[index]?.trim() ?? ""
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw))
        throw new Error(`Check the count in row ${i + 2}.`)
      const n = Number(raw.replaceAll(",", ""))
      if (!Number.isSafeInteger(n))
        throw new Error(`Invalid count in row ${i + 2}.`)
      return n
    }
    return {
      key: row[nameIndex],
      clicks: count(clickIndex),
      impressions: count(impressionIndex),
    }
  })
  const total = entries.reduce(
    (sum, r) => ({
      clicks: sum.clicks + r.clicks,
      impressions: sum.impressions + r.impressions,
    }),
    { clicks: 0, impressions: 0 },
  )
  if (
    !Number.isSafeInteger(total.clicks) ||
    !Number.isSafeInteger(total.impressions)
  )
    throw new Error("CSV totals exceed the supported whole-number range.")
  const pct = (clicks: number, impressions: number) =>
    impressions ? `${((clicks / impressions) * 100).toFixed(2)}%` : "—"
  const count = (value: number, singular: string) =>
    `${value} ${singular}${value === 1 ? "" : "s"}`
  return [
    `${count(entries.length, "row")} · ${count(total.clicks, "click")} · ${count(total.impressions, "impression")} · ${pct(total.clicks, total.impressions)} weighted CTR`,
    "",
    "Top rows by impressions",
    ...entries
      .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks)
      .slice(0, 25)
      .map(
        (r) =>
          `${r.key} · ${count(r.clicks, "click")} / ${count(r.impressions, "impression")} · ${pct(r.clicks, r.impressions)}`,
      ),
  ].join("\n")
}

function sitemapUrls(source: string) {
  if (/<!DOCTYPE/i.test(source))
    throw new Error("Use sitemap XML without a document type declaration.")
  const root = new DOMParser().parseFromString(
    source,
    "application/xml",
  ).documentElement
  if (!["urlset", "sitemapindex"].includes(root.localName))
    throw new Error("Both inputs must be well-formed XML sitemaps.")
  const urls = new Set<string>()
  for (const entry of root.children) {
    if (entry.localName !== (root.localName === "urlset" ? "url" : "sitemap"))
      throw new Error("Unexpected element inside the sitemap.")
    const loc = Array.from(entry.children).find((n) => n.localName === "loc")
    urls.add(webAddress(loc?.textContent?.trim() ?? "").href)
  }
  return { type: root.localName, urls }
}
export function sitemapDiff(previous: string, current: string) {
  const a = sitemapUrls(previous),
    b = sitemapUrls(current)
  if (a.type !== b.type)
    throw new Error(
      "Compare two URL sitemaps or two sitemap indexes of the same type.",
    )
  const removed = [...a.urls].filter((url) => !b.urls.has(url)),
    added = [...b.urls].filter((url) => !a.urls.has(url))
  return [
    `${a.urls.size - removed.length} unchanged · ${added.length} added · ${removed.length} removed`,
    "",
    "Added",
    ...(added.length ? added : ["No URLs added."]),
    "",
    "Removed",
    ...(removed.length ? removed : ["No URLs removed."]),
  ].join("\n")
}
export function redirectMap(source: string) {
  const map = new Map<string, string>()
  for (const line of source.split(/\r?\n/).filter((s) => s.trim())) {
    const urls = line.trim().split(/\s+/)
    if (urls.length !== 2)
      throw new Error(
        "Enter each old URL and its destination on the same line, separated by a space.",
      )
    const [from, to] = urls.map((s) => webAddress(s).href)
    if (map.has(from)) throw new Error(`Multiple rules for ${from}`)
    map.set(from, to)
  }
  // Cache resolved tails so a long migration map is traversed only once.
  const resolved = new Map<
    string,
    { end: string; hops: number; loop: boolean }
  >()
  for (const from of map.keys()) {
    if (resolved.has(from)) continue
    const path = new Set<string>()
    let url = from
    while (map.has(url) && !resolved.has(url) && !path.has(url)) {
      path.add(url)
      url = map.get(url)!
    }
    let tail = resolved.get(url) ?? { end: url, hops: 0, loop: path.has(url) }
    for (const step of Array.from(path).reverse()) {
      tail = { ...tail, hops: tail.hops + 1 }
      resolved.set(step, tail)
    }
  }
  return Array.from(map.keys(), (from) => {
    const r = resolved.get(from)!
    return `${from} → ${r.end} · ${r.loop ? "loop detected" : r.hops === 1 ? "direct" : `${r.hops} redirects`}`
  }).join("\n")
}
