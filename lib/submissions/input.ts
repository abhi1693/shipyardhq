import { z } from "zod"

const slug = z
  .string()
  .min(1)
  .max(150)
  .regex(/^[a-z0-9-]+$/)
const id = z.string().min(1).max(128)
export const INBOX_LIFETIME_DAYS = 30
export const inboxInput = z.strictObject({
  email: z.string().trim().max(254).pipe(z.email()),
  username: z
    .string()
    .trim()
    .max(254)
    .regex(/^[^\r\n\0]*$/)
    .optional(),
  // Preserve whitespace in an app password. Reject only an empty value or controls.
  password: z
    .string()
    .max(1024)
    .regex(/^[^\r\n\0]+$/)
    .refine((s) => !!s.trim()),
  authorized: z.literal(true),
})
export type InboxInput = z.infer<typeof inboxInput>

export function allowsInboxOrigin(origin: string | null) {
  if (!origin) return false
  try {
    const url = new URL(origin)
    return (
      url.protocol === "https:" ||
      (process.env.NODE_ENV === "development" && url.protocol === "http:")
    )
  } catch {
    return false
  }
}

export const startInput = z.strictObject({
  requestId: z.uuid(),
  productVersion: id,
  tagline: z.string().trim().min(1).max(240),
  description: z.string().trim().min(1).max(10000),
  preferences: z.strictObject({
    mode: z.enum(["automatic", "manual"]),
    minimumDr: z.number().int().min(0).max(100),
    allowAccounts: z.boolean(),
    allowLinks: z.boolean(),
  }),
  destinations: z
    .array(z.strictObject({ slug, version: id }))
    .min(1)
    .refine(
      (list) => new Set(list.map((item) => item.slug)).size === list.length,
    ),
  confirmed: z.literal(true),
  inbox: inboxInput.optional(),
})
export type StartInput = z.infer<typeof startInput>

export const campaignInput = z.strictObject({
  campaignId: id,
  version: id,
})
export type CampaignInput = z.infer<typeof campaignInput>

export const assistedConsent = "directory-submission-v1"
export const queueInput = campaignInput.extend({
  consent: z.literal(assistedConsent),
  targetIds: z
    .array(id)
    .min(1)
    .refine((ids) => ids.length === new Set(ids).size),
})
export type QueueInput = z.infer<typeof queueInput>

export const changeInboxInput = campaignInput.extend({
  // Explicit null is a removal. A missing or malformed login must never detach one.
  inbox: inboxInput.nullable(),
})
export type ChangeInboxInput = z.infer<typeof changeInboxInput>
