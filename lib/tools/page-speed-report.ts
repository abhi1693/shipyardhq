import { z } from "zod"

// Keep client-side validation compatible with Shipyard’s script-src policy.
z.config({ jitless: true })

const lighthouse = z.object({
  fetchTime: z.string().optional(),
  finalUrl: z.string().optional(),
  audits: z.record(
    z.string(),
    z.object({
      title: z.string().optional(),
      displayValue: z.string().optional(),
      numericValue: z.number().optional(),
      score: z.number().nullable().optional(),
      details: z
        .object({
          overallSavingsMs: z.number().optional(),
          resources: z.array(z.string()).optional(),
        })
        .loose()
        .optional(),
    }),
  ),
  categories: z.record(
    z.string(),
    z.object({ title: z.string(), score: z.number().nullable() }),
  ),
})
const experience = z.object({
  id: z.string().optional(),
  origin_fallback: z.boolean().optional(),
  metrics: z
    .record(
      z.string(),
      z.object({
        percentile: z.number().nullish(),
        distributions: z
          .array(z.object({ proportion: z.number().min(0).max(1) }))
          .catch([])
          .optional(),
      }),
    )
    .optional(),
})
const agenticAudit = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  displayValue: z.string().optional(),
  mode: z.string(),
  score: z.number().nullable(),
})

const pageSpeedReport = z.object({
  lighthouseResult: lighthouse,
  agenticAudits: z.array(agenticAudit).optional(),
  loadingExperience: experience.optional(),
  originLoadingExperience: experience.optional(),
  strategy: z.enum(["mobile", "desktop"]),
  findings: z
    .array(
      z.object({
        category: z.string(),
        id: z.string(),
        title: z.string(),
        description: z.string().optional(),
        elements: z.array(z.string()).default([]),
      }),
    )
    .default([]),
})

const deliverySchema = z.object({
  url: z.string(),
  html: z.string(),
  durationMs: z.number(),
  sizeBytes: z.number(),
})
export type AgenticAudit = z.infer<typeof agenticAudit>
export type PageSpeedReport = z.infer<typeof pageSpeedReport>
export type DeliveryReport = z.infer<typeof deliverySchema>

export function parsePageSpeedReport(value: unknown) {
  const parsed = pageSpeedReport.safeParse(value)
  if (!parsed.success)
    throw new Error("The PageSpeed report could not be read.")
  return parsed.data
}

export function parseDeliveryReport(value: unknown) {
  const parsed = deliverySchema.safeParse(value)
  if (!parsed.success)
    throw new Error("The page delivery report could not be read.")
  return parsed.data
}
