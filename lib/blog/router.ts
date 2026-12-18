import type { z } from "zod"
import { requestStructured } from "@/lib/server/aiRouter"
import { articleSchema, briefSchema, verdictSchema } from "./policy"
import { prompts } from "./prompts"

const schemas = {
  research: briefSchema,
  drafting: articleSchema,
  reviewing: verdictSchema,
}

export function runEditor<T extends keyof typeof schemas>(
  stage: T,
  evidence: unknown,
): Promise<z.output<(typeof schemas)[T]>>
export function runEditor(stage: keyof typeof schemas, evidence: unknown) {
  return requestStructured(
    `blog_${stage}`,
    schemas[stage],
    prompts[stage],
    evidence,
  )
}
