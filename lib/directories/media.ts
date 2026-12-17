import { MEDIA_HOSTNAME } from "@/lib/images/managed-media"

export const mediaKeyPattern = {
  logo: /^directories\/logos\/[a-f0-9]{64}\.webp$/,
  cover: /^directories\/covers\/[a-f0-9]{64}\.webp$/,
}

export const coverWidths = [320, 640] as const
export const coverVariant = (
  cover: string,
  width: (typeof coverWidths)[number],
) => cover.replace(/\.webp$/, `-${width}.webp`)

export function directoryMediaUrl(key: string) {
  const base = (
    process.env.R2_PUBLIC_BASE_URL?.trim() || "https://" + MEDIA_HOSTNAME
  ).replace(/\/+$/, "")
  return base + "/" + key
}

// Shared editorial artwork. A guide may supply its own cover through the CLI.
export const directoryCovers = {
  launch:
    "directories/covers/c95ee70c4d0fd0127bf7a8bc3f346db09f9bdd88ba4892607aa1071144e20f7a.webp",
  catalog:
    "directories/covers/4c94f4d7f9c23d8151f58564907f76b14b5a6847a1e20d4a464769e019475ccd.webp",
  links:
    "directories/covers/74299d7d064402a2f3fad252502ee106c70531fba893684ee791486fa74efbe5.webp",
} as const
