// Run after adding or changing guide artwork. Commit the small renditions and index.
import { readdir, mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = new URL("../public/guides/", import.meta.url)
const output = new URL("responsive/", root)
await mkdir(output, { recursive: true })
const covers = (await readdir(root))
  .filter((name) => name.endsWith(".webp"))
  .sort()
for (const name of covers) {
  for (const width of [480, 1024]) {
    const image = await sharp(fileURLToPath(new URL(name, root)))
      .resize({ width, withoutEnlargement: true })
      .avif({ quality: 48 })
      .toBuffer()
    await writeFile(
      new URL(`${name.slice(0, -5)}-${width}.avif`, output),
      image,
    )
  }
}
await writeFile(
  new URL("../lib/guides/cover-files.json", import.meta.url),
  JSON.stringify(
    covers.map((name) => `/guides/${name}`),
    null,
    2,
  ) + "\n",
)
