import { z } from "zod"
import {
  ProductType,
  SubmissionCategory,
  SubmissionDirectoryStatus,
  SubmissionLink,
  SubmissionLinkEvidence,
  SubmissionMethod,
  SubmissionPricing,
  ReciprocalLink,
} from "@/lib/vendor/prisma/client/enums"
import { isoDate } from "./catalog"
import { articleReferences, validArticle } from "./article"
import { mediaKeyPattern } from "./media"

const text = (max = 800) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^<>\r\n]+$/, "Use a single line of plain text")
const list = z
  .array(text(480))
  .min(1)
  .max(30)
  .refine(
    (values) => new Set(values).size === values.length,
    "Remove duplicate entries",
  )
const domain = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
    "Use the listing hostname only",
  )
  .refine(
    (value) => !/[.](localhost|internal|local)$/i.test(value),
    "Use a public hostname",
  )

const destination = z
  .string()
  .trim()
  .max(2048)
  .refine((input) => {
    const url = URL.parse(input)
    return (
      !!url &&
      input.startsWith("https://") &&
      !/[\s<>\\]/.test(input) &&
      !url.username &&
      !url.password &&
      !url.port &&
      domain.safeParse(url.hostname).success
    )
  }, "Use a public HTTPS URL without credentials")

// Validate both new guides and the complete result of a partial edit.
// Timestamps and rating history are owned by the database and refresh command.
export const editorialDirectory = z
  .object({
    slug: z
      .string()
      .max(90)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      .refine((s) => s !== "collections", "Reserved route"),
    name: text(100),
    domain,
    status: z.enum(SubmissionDirectoryStatus).default("draft"),
    logo: z.string().regex(mediaKeyPattern.logo).nullish().default(null),
    cover: z.string().regex(mediaKeyPattern.cover).nullish().default(null),
    category: z.enum(SubmissionCategory),
    productTypes: z
      .array(z.enum(ProductType))
      .min(1)
      .transform((t) => [...new Set(t)]),
    summary: text(180),
    headline: text(110).nullish().default(null),
    searchDescription: text(240).nullish().default(null),
    article: z
      .string()
      .trim()
      .max(30000)
      .refine(
        validArticle,
        "Use ## headings followed by paragraphs, simple quotes or links to other guides",
      )
      .nullish()
      .default(null),
    eligibility: text(),
    submissionUrl: destination,
    sourceUrl: destination,
    instructionsOnly: z.boolean().default(false),
    method: z.enum(SubmissionMethod),
    pricing: z.enum(SubmissionPricing).default("unknown"),
    priceNote: text(),
    reciprocal: z.enum(ReciprocalLink).default("unknown"),
    linkType: z.enum(SubmissionLink).default("unknown"),
    linkNote: text(),
    linkSourceUrl: destination.nullish().default(null),
    linkEvidence: z.enum(SubmissionLinkEvidence).default("unknown"),
    requirements: list,
    steps: list,
    review: text(),
    verifiedAt: z
      .union([z.date().transform(isoDate), z.iso.date()])
      .refine(
        (date) => date <= isoDate(new Date()),
        "Use the date you checked the source, not a future date",
      )
      .transform((date) => new Date(date + "T00:00:00.000Z")),
  })
  .superRefine((item, ctx) => {
    if (
      item.status === "published" &&
      (!item.headline || !item.searchDescription || !item.article)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["article"],
        message: "Add a guide with --guide-file before publishing",
      })
    }
    if (item.article && articleReferences(item.article).includes(item.slug)) {
      ctx.addIssue({
        code: "custom",
        path: ["article"],
        message: "Link to a different guide",
      })
    }
    if (
      (item.linkType !== "unknown" || item.linkSourceUrl) &&
      item.linkEvidence === "unknown"
    )
      ctx.addIssue({
        code: "custom",
        path: ["linkEvidence"],
        message: "Identify the source as example, policy or free_plan",
      })
    if (item.linkEvidence !== "unknown" && !item.linkSourceUrl)
      ctx.addIssue({
        code: "custom",
        path: ["linkSourceUrl"],
        message: "Provide a source for the listing link",
      })
    if (
      item.linkEvidence === "free_plan" &&
      item.pricing !== "free" &&
      item.pricing !== "freemium"
    )
      ctx.addIssue({
        code: "custom",
        path: ["pricing"],
        message: "Free-plan evidence requires a free submission option",
      })
  })

export const normalizedHost = (host: string) =>
  host.toLowerCase().replace(/^www\./, "")
