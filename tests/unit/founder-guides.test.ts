import { describe, expect, it } from "vitest"

import { GUIDES, GUIDE_SLUGS, getGuide } from "@/lib/guides/catalog"

function guideWordCount(guide: (typeof GUIDES)[number]) {
  return [
    guide.lede,
    guide.example.title,
    ...guide.example.rows.flatMap((row) => [row.label, row.text]),
    guide.directAnswer,
    ...guide.sections.flatMap((section) => [
      section.title,
      section.summary,
      ...section.paragraphs,
      ...(section.bullets ?? []),
    ]),
    ...guide.faqs.flatMap((faq) => [faq.question, faq.answer]),
  ]
    .join(" ")
    .trim()
    .split(/\s+/).length
}

describe("founder guide catalog", () => {
  it("publishes substantial, uniquely routed guides", () => {
    expect(GUIDES).toHaveLength(12)
    expect(new Set(GUIDE_SLUGS).size).toBe(GUIDE_SLUGS.length)

    for (const guide of GUIDES) {
      expect(guideWordCount(guide)).toBeGreaterThanOrEqual(1600)
      expect(guide.wordCount).toBe(guideWordCount(guide))
      expect(guide.readingMinutes).toBe(Math.round(guide.wordCount / 200))
      expect(guide.sections.length).toBeGreaterThanOrEqual(6)
      expect(guide.faqs.length).toBeGreaterThanOrEqual(4)
      expect(getGuide(guide.slug)).toBe(guide)
    }
  })

  it("has one dated edition per month from January 4 through December 10", () => {
    const dates = GUIDES.map((guide) => guide.editionDate)
    const sorted = dates.toSorted()
    expect(dates).toEqual(sorted.toReversed())
    expect(sorted[0]).toBe("2026-01-04")
    expect(sorted.at(-1)).toBe("2026-12-10")
    expect(sorted.map((date) => date.slice(0, 7))).toEqual(
      Array.from(
        { length: 12 },
        (_, i) => `2026-${String(i + 1).padStart(2, "0")}`,
      ),
    )
    expect(new Set(sorted.map((date) => date.slice(-2))).size).toBeGreaterThan(
      1,
    )
  })

  it("keeps every related-guide link valid and non-recursive", () => {
    for (const guide of GUIDES) {
      expect(guide.relatedSlugs).not.toContain(guide.slug)
      expect(new Set(guide.relatedSlugs).size).toBe(guide.relatedSlugs.length)
      guide.relatedSlugs.forEach((slug) => expect(getGuide(slug)).toBeTruthy())
    }
  })

  it("states link and authority limitations in the backlink guide", () => {
    const guide = getGuide("startup-backlinks-domain-rating")
    const text = JSON.stringify(guide)

    expect(text).toMatch(/do-follow/i)
    expect(text).toMatch(/sponsored/i)
    expect(text).toMatch(/not a Google score/i)
    expect(text).toMatch(/no single listing can guarantee/i)
  })
})
