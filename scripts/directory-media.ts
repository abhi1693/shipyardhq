import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { parseArgs } from "node:util"
import prisma from "@/lib/prisma"
import { directoryCovers, mediaKeyPattern } from "@/lib/directories/media"
import {
  MediaError,
  readPublicDirectoryImage,
  restoreDirectoryMedia,
  storeDirectoryMedia,
} from "@/lib/directories/upload"

const help = `Usage: npm run directories:media -- <action>
  --check              Verify all referenced images on the public R2 host
  --export <folder>    Save the originals into a new local folder
  --from <folder>      Restore those originals and their responsive sizes to R2
Export and restore are previews until you pass --apply. No database rows are changed.`

async function main() {
  const { values } = parseArgs({
    options: {
      help: { type: "boolean" },
      check: { type: "boolean" },
      export: { type: "string" },
      from: { type: "string" },
      apply: { type: "boolean" },
    },
  })
  if (values.help || !Object.keys(values).length) return console.info(help)
  if (
    [values.export, values.from, values.check].filter(Boolean).length !== 1 ||
    (values.apply && values.check)
  )
    throw new MediaError(help)

  const keys = new Set<string>(Object.values(directoryCovers))
  const rows = await prisma.submissionDirectory.findMany({
    select: { logo: true, cover: true },
    orderBy: { slug: "asc" },
  })
  for (const { logo, cover } of rows) {
    if (logo) keys.add(logo)
    if (cover) keys.add(cover)
  }
  if (
    !values.from &&
    !process.env.R2_PUBLIC_BASE_URL?.trim().startsWith("https://")
  )
    throw new MediaError(
      "Set R2_PUBLIC_BASE_URL to the public HTTPS host for this environment.",
    )

  console.info(keys.size, "original images referenced.")
  if (values.export && !values.apply)
    return console.info("Repeat with --apply to create the backup folder.")
  if (values.export) await mkdir(values.export)
  let count = 0
  for (const key of keys) {
    if (!mediaKeyPattern.logo.test(key) && !mediaKeyPattern.cover.test(key))
      throw new MediaError("Unexpected object key in directory data.")
    try {
      const original = values.from
        ? await readFile(join(values.from, key))
        : await readPublicDirectoryImage(key)
      const images = await restoreDirectoryMedia(key, original)
      if (values.export) {
        const target = join(values.export, key)
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, original, { flag: "wx" })
      } else if (values.check) {
        for (const variant of images.slice(1)) {
          if (
            !(await readPublicDirectoryImage(variant.key)).equals(variant.body)
          )
            throw new MediaError("Incorrect image variant: " + variant.key)
        }
      } else if (values.apply) {
        for (const image of images) await storeDirectoryMedia(image)
      }
      count += images.length
    } catch (error) {
      if (error instanceof MediaError) throw error
      throw new MediaError(
        "Unable to process " +
          key +
          ". Check the folder, R2 access and public host.",
      )
    }
  }
  if (values.export)
    console.info(
      "Backed up",
      keys.size,
      "verified originals. Responsive sizes are rebuilt on restore.",
    )
  else if (values.check) console.info("Verified", count, "public images.")
  else if (values.apply)
    console.info("Restored and verified", count, "public images.")
  else
    console.info("Validated", count, "images. Repeat with --apply to upload.")
}

main()
  .catch((error: unknown) => {
    if (error instanceof MediaError) console.error(error.message)
    else if (
      error instanceof TypeError &&
      "code" in error &&
      String(error.code).startsWith("ERR_PARSE_ARGS")
    )
      console.error(help)
    else
      console.error(
        "Check the database connection and use a new folder for exports.",
      )
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
