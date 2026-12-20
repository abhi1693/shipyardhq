import { existsSync, readFileSync } from "node:fs"
import { isDeepStrictEqual, parseArgs } from "node:util"

import { isoDate } from "@/lib/directories/catalog"
import { articleReferences, readGuideFile } from "@/lib/directories/article"
import { editorialDirectory, normalizedHost } from "@/lib/directories/editorial"
import prisma from "@/lib/prisma"
import {
  MediaError,
  prepareDirectoryMedia,
  storeDirectoryMedia,
} from "@/lib/directories/upload"
import { directoryQuery } from "@/lib/directories/database"

const help = `Usage: npm run directories -- <command> [slug] [options]

  list [--due]      Show status and last review, optionally only reviews over 90 days old
  show <slug>       Inspect the full guide
  add <slug>        Create a draft
  edit <slug>       Change only the fields provided
  publish | pause | retire <slug>    Change visibility

All writes preview first. Repeat with --apply to save.
Add and edit fields:
  --name --domain --category --type --summary --eligibility --method
  --submission-url --source-url --pricing --price-note --reciprocal
  --link-type --link-note --link-source-url --link-evidence --review
  --requirement --step --verified-at YYYY-MM-DD
  --logo-file <image> --cover-file <image>  Size and upload to R2 on --apply
  --guide-file <path.md>  Supply the headline, description and original guide before publication
  --instructions-only or --direct
Repeat --type, --requirement and --step to supply lists. An edit replaces the supplied lists.
Use --logo-file=, --cover-file= or --link-source-url= to clear an optional value.
See docs/features/directory-submissions.md for examples and supported values.`

const field = { type: "string" } as const
const repeated = { type: "string", multiple: true } as const
const flag = { type: "boolean" } as const
const options = {
  apply: flag,
  due: flag,
  help: flag,
  name: field,
  domain: field,
  category: field,
  type: repeated,
  summary: field,
  eligibility: field,
  method: field,
  pricing: field,
  reciprocal: field,
  "logo-file": field,
  "cover-file": field,
  "submission-url": field,
  "source-url": field,
  "price-note": field,
  "link-type": field,
  "link-note": field,
  "link-source-url": field,
  "link-evidence": field,
  "guide-file": field,
  "instructions-only": flag,
  direct: flag,
  requirement: repeated,
  step: repeated,
  review: field,
  "verified-at": field,
}
const statuses = new Map([
  ["publish", "published"],
  ["pause", "paused"],
  ["retire", "retired"],
])
const fieldNames: Record<string, string> = {
  type: "productTypes",
  requirement: "requirements",
  step: "steps",
}

class InputError extends Error {}

async function main() {
  const {
    values: {
      apply,
      due,
      help: showHelp,
      direct,
      "instructions-only": instructionsOnly,
      "guide-file": guideFile,
      "logo-file": logoFile,
      "cover-file": coverFile,
      ...fields
    },
    positionals: [action, slug, ...extra],
  } = parseArgs({ options, allowPositionals: true })
  if (showHelp || !action) {
    console.info(help)
    return
  }
  const status = statuses.get(action)
  const editing = action === "add" || action === "edit"
  if (
    extra.length ||
    (!editing && !status && !["show", "list"].includes(action)) ||
    (action === "list" ? !!slug : !slug) ||
    (due && action !== "list") ||
    (direct && instructionsOnly) ||
    (!editing &&
      (Object.keys(fields).length ||
        instructionsOnly ||
        direct ||
        guideFile !== undefined ||
        logoFile !== undefined ||
        coverFile !== undefined))
  )
    throw new InputError(help)

  if (action === "list") {
    const rows = await prisma.submissionDirectory.findMany({
      where: due
        ? {
            status: "published",
            verifiedAt: { lt: new Date(Date.now() - 90 * 86400000) },
          }
        : {},
      orderBy: { slug: "asc" },
      select: {
        slug: true,
        status: true,
        domain: true,
        verifiedAt: true,
        ratings: {
          orderBy: { measuredOn: "desc" },
          take: 1,
          select: { measuredOn: true },
        },
      },
    })
    console.table(
      rows.map(({ slug, status, domain, verifiedAt, ratings }) => ({
        slug,
        status,
        domain,
        reviewed: isoDate(verifiedAt),
        ratingChecked: ratings[0] ? isoDate(ratings[0].measuredOn) : "—",
      })),
    )
    return
  }

  const current = await directoryQuery(
    prisma.submissionDirectory.findUnique({
      where: { slug },
    }),
  )
  if (action === "add" && current)
    throw new InputError("Slug already exists. Use edit to update it.")
  if (action !== "add" && !current)
    throw new InputError("No directory with this slug.")
  if (action === "show") {
    console.dir(current, { depth: null })
    return
  }

  const patch: Record<string, unknown> = Object.fromEntries(
    Object.entries(fields).map(([option, value]) => {
      const key =
        fieldNames[option] ??
        option.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())
      return [key, key === "linkSourceUrl" && value === "" ? null : value]
    }),
  )
  if (direct || instructionsOnly) patch.instructionsOnly = !!instructionsOnly
  if (guideFile !== undefined) {
    if (!guideFile.endsWith(".md") || !existsSync(guideFile))
      throw new InputError("Provide the path to a Markdown guide.")
    const copy = readGuideFile(readFileSync(guideFile, "utf8"))
    if (!copy)
      throw new InputError(
        "Start with # Headline, a blank line, a search description, then a blank line and the article.",
      )
    Object.assign(patch, copy)
  }
  const media: Awaited<ReturnType<typeof prepareDirectoryMedia>> = []
  for (const [kind, file] of [
    ["logo", logoFile],
    ["cover", coverFile],
  ] as const) {
    if (file === undefined) continue
    if (file === "") {
      patch[kind] = null
      continue
    }
    const prepared = await prepareDirectoryMedia(kind, file)
    patch[kind] = prepared[0].key
    media.push(...prepared)
  }
  const result = editorialDirectory.safeParse({
    ...current,
    slug,
    ...patch,
    ...(status ? { status } : {}),
  })
  if (!result.success)
    throw new InputError(
      result.error.issues
        .map((i) => i.path.join(".") + " – " + i.message)
        .join("\n"),
    )
  const data = result.data
  if (data.article && (guideFile || data.status === "published")) {
    const references = articleReferences(data.article)
    if (references.length) {
      const known = await prisma.submissionDirectory.count({
        where: { slug: { in: references } },
      })
      if (known !== references.length)
        throw new InputError("The article links to an unknown directory slug.")
    }
    const duplicate = await prisma.submissionDirectory.findFirst({
      where: {
        slug: { not: slug },
        OR: [
          { headline: data.headline },
          { searchDescription: data.searchDescription },
          { article: data.article },
        ],
      },
      select: { slug: true },
    })
    if (duplicate)
      throw new InputError(
        "Use distinct headlines, descriptions and copy. Matching guide: " +
          duplicate.slug,
      )
  }
  if (current && current.domain !== data.domain)
    throw new InputError(
      "Domain changes would mix rating histories. Retire this guide and add a new slug.",
    )
  if (!current) {
    const host = normalizedHost(data.domain)
    if (
      await prisma.submissionDirectory.count({
        where: { domain: { in: [host, "www." + host] } },
      })
    )
      throw new InputError("This host already has a directory.")
  }
  if (
    normalizedHost(new URL(data.submissionUrl).hostname) !==
    normalizedHost(data.domain)
  )
    console.warn(
      "Check the cross-domain submission destination",
      data.submissionUrl,
    )

  const changes = Object.keys(data).filter(
    (key) =>
      !current ||
      !isDeepStrictEqual(
        current[key as keyof typeof current],
        data[key as keyof typeof data],
      ),
  )
  if (!changes.length && !media.length) {
    console.info("No changes for", slug)
    return
  }
  console.info(apply ? "Saving" : "Preview", action, slug)
  console.dir(
    Object.fromEntries(changes.map((k) => [k, data[k as keyof typeof data]])),
  )
  if (media.length)
    console.info(
      "R2 images",
      media.length,
      "bytes",
      media.reduce((sum, file) => sum + file.body.length, 0),
    )
  if (!apply) {
    console.info("Nothing written. Repeat with --apply to save.")
    return
  }
  for (const file of media)
    console.info(await storeDirectoryMedia(file), file.key)
  if (!changes.length) return
  if (current) {
    await directoryQuery(
      prisma.submissionDirectory.update({
        where: { slug, updatedAt: current.updatedAt },
        data: {
          ...data,
          ...(data.status === "published" && !current.publishedAt
            ? { publishedAt: new Date() }
            : {}),
        },
      }),
    )
  } else {
    await directoryQuery(prisma.submissionDirectory.create({ data }))
  }
  console.info("Saved", slug, data.status)
}
main()
  .catch((error: unknown) => {
    if (
      error instanceof InputError ||
      error instanceof MediaError ||
      (error instanceof TypeError &&
        "code" in error &&
        String(error.code).startsWith("ERR_PARSE_ARGS"))
    )
      console.error(error.message)
    else
      console.error(
        "Directory write or lookup failed. Check the database connection, migrations, uniqueness and concurrent edits.",
      )
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
