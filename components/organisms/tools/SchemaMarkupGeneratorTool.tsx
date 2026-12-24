"use client"

import { useState } from "react"

import { DatePicker } from "@/components/atoms/date-picker"
import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import { wrapJsonLdInScriptTag } from "@/lib/tools/generators"
import {
  type SchemaType,
  validateSchemaValues,
} from "@/lib/tools/schema-markup-validation"

import {
  ToolSelect,
  CopyableCode,
  ToolField,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "./ToolWorkspaceUi"

const TYPES: { value: SchemaType; label: string; helper: string }[] = [
  {
    value: "Organization",
    label: "Organization",
    helper: "Company or project identity",
  },
  { value: "Article", label: "Article", helper: "Editorial or guide page" },
  { value: "Product", label: "Product", helper: "Product with an offer" },
  { value: "FAQPage", label: "FAQ", helper: "Visible questions and answers" },
  { value: "HowTo", label: "How-to", helper: "Ordered instructions" },
  {
    value: "LocalBusiness",
    label: "Local business",
    helper: "Public location and phone",
  },
  { value: "Event", label: "Event", helper: "Dated online or physical event" },
  { value: "BreadcrumbList", label: "Breadcrumbs", helper: "Page hierarchy" },
  { value: "JobPosting", label: "Job posting", helper: "Public open role" },
]

type Values = Record<string, string>

const DEFAULTS: Values = {
  name: "",
  description: "",
  url: "",
  image: "",
  secondary: "",
  tertiary: "",
  items: "",
  currency: "",
  availability: "unspecified",
  attendanceMode: "unspecified",
  location: "",
  employmentType: "unspecified",
}

function compact<T extends Record<string, unknown>>(object: T): T {
  return Object.fromEntries(
    Object.entries(object).filter(
      ([, value]) =>
        value !== "" &&
        value !== undefined &&
        (!Array.isArray(value) || value.length),
    ),
  ) as T
}

function lines(value: string) {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function buildSchema(type: SchemaType, values: Values) {
  const base = {
    "@context": "https://schema.org",
    "@type": type,
    name: values.name.trim(),
    description: values.description.trim(),
    url: values.url.trim(),
    image: values.image.trim(),
  }
  if (type === "Organization")
    return compact({
      ...base,
      logo: values.image.trim(),
      sameAs: lines(values.items),
    })
  if (type === "Article")
    return compact({
      ...base,
      headline: values.name.trim(),
      datePublished: values.secondary,
      dateModified: values.tertiary,
      author: values.items.trim()
        ? { "@type": "Person", name: values.items.trim() }
        : undefined,
    })
  if (type === "Product")
    return compact({
      ...base,
      sku: values.secondary,
      brand: values.tertiary
        ? { "@type": "Brand", name: values.tertiary }
        : undefined,
      offers: values.items.trim()
        ? {
            "@type": "Offer",
            price: values.items.trim(),
            priceCurrency: values.currency.trim().toUpperCase(),
            ...(values.availability !== "unspecified"
              ? { availability: `https://schema.org/${values.availability}` }
              : {}),
            ...(values.url.trim() ? { url: values.url.trim() } : {}),
          }
        : undefined,
    })
  if (type === "FAQPage")
    return compact({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: lines(values.items).flatMap((line) => {
        const [question, ...answers] = line.split("|")
        const answer = answers.join("|").trim()
        return question?.trim() && answer
          ? [
              {
                "@type": "Question",
                name: question.trim(),
                acceptedAnswer: { "@type": "Answer", text: answer },
              },
            ]
          : []
      }),
    })
  if (type === "HowTo")
    return compact({
      ...base,
      totalTime: values.secondary,
      supply: lines(values.tertiary).map((name) => ({
        "@type": "HowToSupply",
        name,
      })),
      step: lines(values.items).map((text, index) => ({
        "@type": "HowToStep",
        position: index + 1,
        text,
      })),
    })
  if (type === "LocalBusiness")
    return compact({
      ...base,
      telephone: values.secondary,
      address: values.tertiary
        ? { "@type": "PostalAddress", streetAddress: values.tertiary }
        : undefined,
      openingHours: lines(values.items),
    })
  if (type === "Event")
    return compact({
      ...base,
      startDate: values.secondary,
      endDate: values.tertiary,
      eventAttendanceMode:
        values.attendanceMode !== "unspecified"
          ? `https://schema.org/${values.attendanceMode === "online" ? "Online" : "Offline"}EventAttendanceMode`
          : undefined,
      location: values.location.trim()
        ? values.attendanceMode === "online"
          ? { "@type": "VirtualLocation", url: values.location.trim() }
          : {
              "@type": "Place",
              address: {
                "@type": "PostalAddress",
                streetAddress: values.location.trim(),
              },
            }
        : undefined,
      organizer: values.items.trim()
        ? { "@type": "Organization", name: values.items.trim() }
        : undefined,
    })
  if (type === "BreadcrumbList")
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: lines(values.items).flatMap((line, index) => {
        const [name, ...urlParts] = line.split("|")
        const item = urlParts.join("|").trim()
        return name?.trim() && item
          ? [
              {
                "@type": "ListItem",
                position: index + 1,
                name: name.trim(),
                item,
              },
            ]
          : []
      }),
    }
  return compact({
    ...base,
    title: values.name.trim(),
    datePosted: values.secondary,
    validThrough: values.tertiary,
    employmentType:
      values.employmentType === "unspecified"
        ? undefined
        : values.employmentType,
    jobLocation: values.location.trim()
      ? {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            streetAddress: values.location.trim(),
          },
        }
      : undefined,
    hiringOrganization: values.items.trim()
      ? { "@type": "Organization", name: values.items.trim() }
      : undefined,
  })
}

function fieldLabels(type: SchemaType) {
  const map: Record<
    SchemaType,
    { secondary: string; tertiary: string; items: string; itemsHint: string }
  > = {
    Organization: {
      secondary: "",
      tertiary: "",
      items: "Social profile URLs",
      itemsHint: "One absolute URL per line",
    },
    Article: {
      secondary: "Published date",
      tertiary: "Modified date",
      items: "Author name",
      itemsHint: "Visible article author",
    },
    Product: {
      secondary: "SKU",
      tertiary: "Brand",
      items: "Price",
      itemsHint: "Example: 29.00",
    },
    FAQPage: {
      secondary: "",
      tertiary: "",
      items: "Questions and answers",
      itemsHint: "One Question | Answer pair per line",
    },
    HowTo: {
      secondary: "Total time",
      tertiary: "Supplies",
      items: "Steps",
      itemsHint: "One step per line",
    },
    LocalBusiness: {
      secondary: "Phone",
      tertiary: "Street address",
      items: "Opening hours",
      itemsHint: "One Schema.org hours value per line",
    },
    Event: {
      secondary: "Start date and time",
      tertiary: "End date and time",
      items: "Organizer",
      itemsHint: "Organization name",
    },
    BreadcrumbList: {
      secondary: "",
      tertiary: "",
      items: "Breadcrumbs",
      itemsHint: "One Label | URL pair per line",
    },
    JobPosting: {
      secondary: "Posted date",
      tertiary: "Valid through",
      items: "Hiring organization",
      itemsHint: "Organization name",
    },
  }
  return map[type]
}

export function SchemaMarkupGeneratorTool() {
  const [type, setType] = useState<SchemaType>("Organization")
  const [values, setValues] = useState(DEFAULTS)
  const labels = fieldLabels(type)
  const issues = validateSchemaValues(type, values)
  const ready = Object.keys(issues).length === 0
  const hasContent = [
    "name",
    "description",
    "url",
    "image",
    "secondary",
    "tertiary",
    "items",
    "currency",
    "location",
  ].some((field) => values[field]?.trim())
  const schema = buildSchema(type, values)
  const json = JSON.stringify(schema, null, 2)
  const output = wrapJsonLdInScriptTag(json)
  const update = (field: string, value: string) =>
    setValues((current) => ({ ...current, [field]: value }))

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel>
        <div className="space-y-5">
          <ToolField htmlFor="schema-type" label="Schema type">
            <ToolSelect
              id="schema-type"
              className="border-slate-500! bg-white"
              value={type}
              onValueChange={(value) => {
                setType(value as SchemaType)
                setValues({ ...DEFAULTS })
              }}
              options={TYPES.map((item) => [
                item.value,
                `${item.label} — ${item.helper}`,
              ])}
            />
          </ToolField>
          {!["FAQPage", "BreadcrumbList"].includes(type) ? (
            <>
              <ToolField
                htmlFor="schema-name"
                label={
                  type === "Article"
                    ? "Headline"
                    : type === "JobPosting"
                      ? "Job title"
                      : "Name"
                }
                required
                error={values.name.trim() ? issues.name : undefined}
              >
                <Input
                  id="schema-name"
                  placeholder="Studio Calendar"
                  value={values.name}
                  onChange={(event) => update("name", event.target.value)}
                  className="h-10 border-slate-500! bg-white"
                  aria-invalid={Boolean(values.name.trim() && issues.name)}
                />
              </ToolField>
              <ToolField
                htmlFor="schema-description"
                label="Description"
                required={type === "JobPosting"}
                error={
                  values.description.trim() ? issues.description : undefined
                }
              >
                <Textarea
                  id="schema-description"
                  placeholder="Booking software for independent tutors."
                  value={values.description}
                  onChange={(event) =>
                    update("description", event.target.value)
                  }
                  className="min-h-24 border-slate-500! bg-white"
                />
              </ToolField>
              <ToolField
                htmlFor="schema-url"
                label={type === "Event" ? "Event URL" : "Canonical URL"}
                error={values.url.trim() ? issues.url : undefined}
              >
                <Input
                  id="schema-url"
                  aria-invalid={Boolean(values.url.trim() && issues.url)}
                  aria-describedby={
                    values.url.trim() && issues.url
                      ? "schema-url-error"
                      : undefined
                  }
                  placeholder="https://example.com/product"
                  type="url"
                  value={values.url}
                  onChange={(event) => update("url", event.target.value)}
                  className="h-10 border-slate-500! bg-white"
                />
              </ToolField>
              <ToolField
                htmlFor="schema-image"
                label="Image URL"
                hint="Optional"
                error={values.image.trim() ? issues.image : undefined}
              >
                <Input
                  id="schema-image"
                  aria-invalid={Boolean(values.image.trim() && issues.image)}
                  aria-describedby={
                    values.image.trim() && issues.image
                      ? "schema-image-error"
                      : undefined
                  }
                  placeholder="https://example.com/product.png"
                  type="url"
                  value={values.image}
                  onChange={(event) => update("image", event.target.value)}
                  className="h-10 border-slate-500! bg-white"
                />
              </ToolField>
            </>
          ) : null}
          <div className="grid gap-5 sm:grid-cols-2">
            {labels.secondary ? (
              <ToolField
                htmlFor="schema-secondary"
                label={labels.secondary}
                error={values.secondary.trim() ? issues.secondary : undefined}
              >
                {labels.secondary.toLowerCase().includes("date") ||
                labels.secondary === "Valid through" ? (
                  <DatePicker
                    id="schema-secondary"
                    className="border-slate-500! bg-white"
                    label={labels.secondary}
                    value={values.secondary}
                    includeTime
                    onValueChange={(value) => update("secondary", value)}
                  />
                ) : (
                  <Input
                    id="schema-secondary"
                    value={values.secondary}
                    onChange={(event) =>
                      update("secondary", event.target.value)
                    }
                    className="h-10 border-slate-500! bg-white"
                  />
                )}
              </ToolField>
            ) : null}
            {labels.tertiary ? (
              <ToolField htmlFor="schema-tertiary" label={labels.tertiary}>
                {labels.tertiary.toLowerCase().includes("date") ||
                labels.tertiary === "Valid through" ? (
                  <DatePicker
                    id="schema-tertiary"
                    className="border-slate-500! bg-white"
                    label={labels.tertiary}
                    value={values.tertiary}
                    includeTime
                    onValueChange={(value) => update("tertiary", value)}
                  />
                ) : (
                  <Input
                    id="schema-tertiary"
                    value={values.tertiary}
                    onChange={(event) => update("tertiary", event.target.value)}
                    className="h-10 border-slate-500! bg-white"
                  />
                )}
              </ToolField>
            ) : null}
          </div>
          {type === "Product" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <ToolField
                htmlFor="schema-items"
                label="Price"
                hint="Use 0 for free"
                error={values.items.trim() ? issues.items : undefined}
                required
              >
                <Input
                  id="schema-items"
                  inputMode="decimal"
                  aria-invalid={Boolean(values.items.trim() && issues.items)}
                  aria-describedby={
                    values.items.trim() && issues.items
                      ? "schema-items-error"
                      : undefined
                  }
                  placeholder="29.00"
                  value={values.items}
                  onChange={(event) => update("items", event.target.value)}
                  className="h-10 border-slate-500! bg-white"
                />
              </ToolField>
              <ToolField
                htmlFor="schema-currency"
                label="Price currency"
                hint="ISO code, e.g. USD"
                error={values.currency.trim() ? issues.currency : undefined}
                required
              >
                <Input
                  id="schema-currency"
                  aria-invalid={Boolean(
                    values.currency.trim() && issues.currency,
                  )}
                  aria-describedby={
                    values.currency.trim() && issues.currency
                      ? "schema-currency-error"
                      : undefined
                  }
                  value={values.currency}
                  maxLength={3}
                  onChange={(event) => update("currency", event.target.value)}
                  className="h-10 border-slate-500! bg-white"
                />
              </ToolField>
              <ToolField
                htmlFor="schema-availability"
                label="Availability"
                hint="Only if shown on your page"
              >
                <ToolSelect
                  id="schema-availability"
                  className="border-slate-500! bg-white"
                  value={values.availability}
                  onValueChange={(value) => update("availability", value)}
                  options={[
                    ["unspecified", "Not specified"],
                    ["InStock", "In stock"],
                    ["OutOfStock", "Out of stock"],
                    ["PreOrder", "Preorder"],
                  ]}
                />
              </ToolField>
            </div>
          )}
          {type === "Event" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <ToolField
                htmlFor="schema-attendance"
                label="Attendance mode"
                required
              >
                <ToolSelect
                  id="schema-attendance"
                  className="border-slate-500! bg-white"
                  value={values.attendanceMode}
                  onValueChange={(value) =>
                    setValues((current) => ({
                      ...current,
                      attendanceMode: value,
                      location: "",
                    }))
                  }
                  options={[
                    ["unspecified", "Choose a mode"],
                    ["online", "Online"],
                    ["offline", "In person"],
                  ]}
                />
              </ToolField>
              <ToolField
                htmlFor="schema-location"
                label={
                  values.attendanceMode === "online"
                    ? "Join URL"
                    : "Venue street address"
                }
                error={values.location.trim() ? issues.location : undefined}
                required
              >
                <Input
                  id="schema-location"
                  aria-invalid={Boolean(
                    values.location.trim() && issues.location,
                  )}
                  aria-describedby={
                    values.location.trim() && issues.location
                      ? "schema-location-error"
                      : undefined
                  }
                  value={values.location}
                  onChange={(event) => update("location", event.target.value)}
                  className="h-10 border-slate-500! bg-white"
                />
              </ToolField>
            </div>
          )}
          {type === "JobPosting" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <ToolField
                htmlFor="schema-location"
                label="Job location address"
                required
              >
                <Input
                  id="schema-location"
                  value={values.location}
                  onChange={(event) => update("location", event.target.value)}
                  className="h-10 border-slate-500! bg-white"
                />
              </ToolField>
              <ToolField
                htmlFor="schema-employment"
                label="Employment type"
                hint="Only if shown in the posting"
              >
                <ToolSelect
                  id="schema-employment"
                  className="border-slate-500! bg-white"
                  value={values.employmentType}
                  onValueChange={(value) => update("employmentType", value)}
                  options={[
                    ["unspecified", "Not specified"],
                    ["FULL_TIME", "Full time"],
                    ["PART_TIME", "Part time"],
                    ["CONTRACTOR", "Contractor"],
                    ["TEMPORARY", "Temporary"],
                    ["INTERN", "Intern"],
                  ]}
                />
              </ToolField>
            </div>
          )}
          {type !== "Product" && (
            <ToolField
              htmlFor="schema-items"
              label={labels.items}
              hint={labels.itemsHint}
              error={values.items.trim() ? issues.items : undefined}
              required={[
                "FAQPage",
                "HowTo",
                "BreadcrumbList",
                "JobPosting",
              ].includes(type)}
            >
              {["Article", "Event", "JobPosting"].includes(type) ? (
                <Input
                  id="schema-items"
                  aria-invalid={Boolean(values.items.trim() && issues.items)}
                  aria-describedby={
                    values.items.trim() && issues.items
                      ? "schema-items-error"
                      : undefined
                  }
                  value={values.items}
                  onChange={(event) => update("items", event.target.value)}
                  className="h-10 border-slate-500! bg-white"
                  placeholder={labels.itemsHint}
                />
              ) : (
                <Textarea
                  id="schema-items"
                  aria-invalid={Boolean(values.items.trim() && issues.items)}
                  aria-describedby={
                    values.items.trim() && issues.items
                      ? "schema-items-error"
                      : undefined
                  }
                  placeholder={
                    type === "Organization"
                      ? "https://example.com/profile"
                      : type === "BreadcrumbList"
                        ? "Home | https://example.com/"
                        : labels.itemsHint
                  }
                  value={values.items}
                  onChange={(event) => update("items", event.target.value)}
                  className="min-h-32 border-slate-500! bg-white font-mono text-sm leading-6"
                />
              )}
            </ToolField>
          )}
          {type === "FAQPage" && (
            <p className="text-sm leading-6 text-slate-600">
              Google no longer shows FAQ rich results. Use this markup only for
              questions and answers visible on the same page.
            </p>
          )}
        </div>
      </ToolInputPanel>
      {hasContent && !ready && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <p className="font-semibold">
            Complete these details before copying the markup:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {Object.values(issues).map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
      {hasContent && ready && (
        <ToolPanel
          id="schema-output"
          title="Generated JSON-LD"
          description="Validate this again on the deployed page and keep it aligned with visible content."
          action={
            <ToolStatusBadge tone="good">Ready to review</ToolStatusBadge>
          }
        >
          <CopyableCode code={output} label={`${type} JSON-LD`} />
        </ToolPanel>
      )}
    </ToolWorkspaceGrid>
  )
}
