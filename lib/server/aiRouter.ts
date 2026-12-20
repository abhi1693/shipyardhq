import { z } from "zod"

const editorialModel = "gpt-6.3-astra"
const listingModel = "gpt-6-luna"

// Only server code selects a task. Never merge request data into this configuration.
const tasks = {
  blog_research: { model: editorialModel, effort: "high", timeout: 240000 },
  blog_drafting: { model: editorialModel, effort: "high", timeout: 240000 },
  blog_reviewing: { model: editorialModel, effort: "xhigh", timeout: 240000 },
  product_autofill: { model: listingModel, effort: "none", timeout: 30000 },
  product_description: {
    model: "gpt-6.1-terra",
    effort: "low",
    timeout: 30000,
  },
} as const

function routerTarget() {
  // A configured target always wins, including when it is invalid. Never
  // redirect a request to another account on a configuration error.
  const target = process.env.AI_ROUTER_TARGET?.trim()
  const route =
    target ?? `pool/${process.env.AI_ROUTER_POOL?.trim() ?? "openai"}`
  if (!/^(?:pool|provider)\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(route)) {
    if (target === undefined) throw Error("Invalid AI_ROUTER_POOL")
    throw Error(
      "Invalid AI_ROUTER_TARGET. Expected pool/<name> or provider/<name>.",
    )
  }
  return route
}

export class RouterError extends Error {
  constructor(readonly status: number) {
    super("AI router returned HTTP " + status)
  }
}

const completion = z.object({
  model: z.string(),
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

export async function requestStructured<T extends z.ZodType>(
  task: keyof typeof tasks,
  validator: T,
  instructions: string,
  evidence: unknown,
  signal?: AbortSignal,
): Promise<z.output<T>> {
  const { model, effort, timeout } = tasks[task]
  const research = task === "blog_research"
  const deadline = AbortSignal.timeout(timeout)
  const token = process.env.AI_ROUTER?.trim()
  if (!token) throw Error("AI_ROUTER is missing")

  const target = routerTarget()

  // The router accepts a structural schema. Apply all content rules locally too.
  const schema = z.toJSONSchema(validator, {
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
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      body: JSON.stringify({
        model: `${target}/${model}`,
        reasoning_effort: effort,
        ...(research ? { web_search_options: {} } : {}),
        messages: [
          { role: "system", content: instructions },
          { role: "user", content: JSON.stringify(evidence) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: task, strict: true, schema },
        },
      }),
    },
  )
  if (!response.ok) {
    await response.body?.cancel()
    throw new RouterError(response.status)
  }
  const result = completion.safeParse(await response.json())
  if (!result.success || result.data.model !== model)
    throw Error("Invalid AI router completion")
  // Trust only the router's completed search count, never model-generated citations.
  const searched = result.data.web_search_calls > 0
  if (searched !== research) throw Error("Unexpected AI router search activity")
  const content = result.data.choices[0].message.content
  let value: unknown
  try {
    value = JSON.parse(content)
  } catch {
    throw Error("Invalid editor JSON")
  }
  const parsed = validator.safeParse(value)
  if (!parsed.success) throw Error("Invalid editorial output")
  return parsed.data
}
