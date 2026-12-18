import { z } from "zod"
import { MAX_KEYWORDS, MAX_KEYWORD_LENGTH } from "./constants"
import { addProductSchema, fieldErrors } from "./schema"

const keywordList = z
  .array(
    z
      .string()
      .trim()
      .min(1)
      .max(MAX_KEYWORD_LENGTH)
      .refine((word) => !word.includes(",")),
  )
  .max(MAX_KEYWORDS)

export function readProductForm(form: FormData) {
  const input: Record<string, unknown> = Object.create(null)
  for (const [key, value] of form) {
    if (key.startsWith("$ACTION_")) continue
    if (typeof value !== "string" || Object.hasOwn(input, key))
      return {
        error: "Please submit a single value for each listing field.",
      } as const
    if (
      [
        "keywords",
        "platforms",
        "categoryIds",
        "alternativeIds",
        "galleryMedia",
      ].includes(key)
    ) {
      try {
        input[key] = JSON.parse(value)
      } catch {
        return {
          error: "Some listing fields are invalid. Review your selections.",
        } as const
      }
    } else if (key === "startingPriceCents") {
      input[key] = /^\d+$/.test(value) ? Number(value) : NaN
    } else input[key] = value
  }
  const words = keywordList.safeParse(input.keywords ?? [])
  if (!words.success)
    return {
      error: "Use up to 10 keywords of 32 characters each.",
      fieldErrors: { keywordsText: "Check your keywords." },
    } as const
  const parsed = addProductSchema.safeParse({
    ...input,
    keywordsText: words.data.join(", "),
    categoryIds:
      input.categoryIds ?? (input.categoryId ? [input.categoryId] : []),
  })
  if (!parsed.success)
    return {
      error: "Review the highlighted listing fields.",
      fieldErrors: fieldErrors(parsed.error.issues),
    } as const
  return { values: parsed.data } as const
}
