import { z } from "zod"
import { articleSchema, briefSchema, verdictSchema } from "./policy"
import { prompts } from "./prompts"

const model = "gpt-6.3-astra"
const schemas = {
  research: briefSchema,
  drafting: articleSchema,
  reviewing: verdictSchema,
}
const completion = z.object({
  model: z.literal(model),
  web_search_calls: z.number().int().min(0).max(12),
  choices: z.tuple([
    z.object({
      finish_reason: z.literal("stop"),
      message: z.object({
        role: z.literal("assistant"),
        content: z.string().min(1).max(100000),
        refusal: z.null().optional(),
        tool_calls: z.null().optional(),
        function_call: z.null().optional(),
      }),
    }),
  ]),
})

export async function runEditor<T extends keyof typeof schemas>(
  stage: T,
  evidence: unknown,
): Promise<z.output<(typeof schemas)[T]>> {
  const token = process.env.AI_ROUTER?.trim()
  if (!token) throw Error("AI_ROUTER is missing")

  // The router accepts a structural schema. Apply all content rules locally too.
  const schema = z.toJSONSchema(schemas[stage], {
    target: "draft-7",
    override: ({ jsonSchema }) => {
      for (const key of ["$schema", "minLength", "maxLength"])
        delete jsonSchema[key]
    },
  })
  const response = await fetch(
    process.env.AI_ROUTER_URL || "http://localhost:4501/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(240000),
      body: JSON.stringify({
        model: `pool/openai/${model}`,
        reasoning_effort: stage === "reviewing" ? "xhigh" : "high",
        ...(stage === "research" ? { web_search_options: {} } : {}),
        messages: [
          { role: "system", content: prompts[stage] },
          { role: "user", content: JSON.stringify(evidence) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "blog_" + stage, strict: true, schema },
        },
      }),
    },
  )
  if (!response.ok) {
    await response.body?.cancel()
    throw Error("AI router returned HTTP " + response.status)
  }
  const result = completion.safeParse(await response.json())
  if (!result.success) throw Error("Invalid AI router completion")
  // Trust only the router's completed search count, never model-generated citations.
  const searched = result.data.web_search_calls > 0
  if (searched !== (stage === "research"))
    throw Error("Unexpected AI router search activity")
  const content = result.data.choices[0].message.content
  let value: unknown
  try {
    value = JSON.parse(content)
  } catch {
    throw Error("Invalid editor JSON")
  }
  const parsed = schemas[stage].safeParse(value)
  if (!parsed.success) throw Error("Invalid editorial output")
  return parsed.data as z.output<(typeof schemas)[T]>
}
