"use client"

import { useMemo, useState } from "react"

import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import {
  ToolSelect,
  CopyableCode,
  DownloadTextButton,
  ToolField,
  ToolMetric,
  ToolInputPanel,
  ToolPanel,
  ToolStatusBadge,
  ToolWorkspaceGrid,
} from "@/components/organisms/tools/ToolWorkspaceUi"
import {
  generateSoftwareApplicationSchema,
  wrapJsonLdInScriptTag,
} from "@/lib/tools/generators"
import { validateSoftwareApplicationValues } from "@/lib/tools/schema-markup-validation"

const inputClassName = "h-10 border-slate-500! bg-white"

const categories = [
  "BusinessApplication",
  "DeveloperApplication",
  "DesignApplication",
  "FinanceApplication",
  "GameApplication",
  "HealthApplication",
  "SecurityApplication",
  "UtilitiesApplication",
] as const

export function SoftwareApplicationSchemaGeneratorTool() {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [url, setUrl] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [applicationCategory, setApplicationCategory] = useState(
    "BusinessApplication",
  )
  const [operatingSystem, setOperatingSystem] = useState("")
  const [price, setPrice] = useState("")
  const [currency, setCurrency] = useState("")

  const json = useMemo(
    () =>
      generateSoftwareApplicationSchema({
        name,
        description,
        url,
        imageUrl,
        applicationCategory,
        operatingSystem,
        price,
        currency,
      }),
    [
      applicationCategory,
      currency,
      description,
      imageUrl,
      name,
      operatingSystem,
      price,
      url,
    ],
  )
  const script = wrapJsonLdInScriptTag(json)
  const issues = validateSoftwareApplicationValues({
    name,
    description,
    url,
    imageUrl,
    operatingSystem,
    price,
    currency,
  })
  const requiredFields = [
    name,
    description,
    url,
    applicationCategory,
    operatingSystem,
    price,
    currency,
  ]
  const completeCount = requiredFields.filter((value) => value.trim()).length
  const isComplete = Object.keys(issues).length === 0

  return (
    <ToolWorkspaceGrid>
      <ToolInputPanel>
        <div className="space-y-5">
          <ToolField htmlFor="software-name" label="Product name" required>
            <Input
              id="software-name"
              placeholder="Studio Calendar"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClassName}
            />
          </ToolField>
          <ToolField
            htmlFor="software-description"
            label="Product description"
            hint={`${description.length}/300`}
            required
          >
            <Textarea
              id="software-description"
              placeholder="Help tutors publish availability and book lessons."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={300}
              className="min-h-28 border-slate-500! bg-white"
            />
          </ToolField>
          <ToolField
            htmlFor="software-url"
            label="Canonical URL"
            error={url.trim() ? issues.url : undefined}
            required
          >
            <Input
              id="software-url"
              type="url"
              aria-invalid={Boolean(url.trim() && issues.url)}
              aria-describedby={
                url.trim() && issues.url ? "software-url-error" : undefined
              }
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              className={inputClassName}
              placeholder="https://example.com"
            />
          </ToolField>
          <ToolField
            htmlFor="software-image"
            label="Product image URL"
            error={imageUrl.trim() ? issues.imageUrl : undefined}
          >
            <Input
              id="software-image"
              aria-invalid={Boolean(imageUrl.trim() && issues.imageUrl)}
              aria-describedby={
                imageUrl.trim() && issues.imageUrl
                  ? "software-image-error"
                  : undefined
              }
              type="url"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              className={inputClassName}
              placeholder="https://example.com/product.png"
            />
          </ToolField>
          <div className="grid gap-5 sm:grid-cols-2">
            <ToolField
              htmlFor="software-category"
              label="Application category"
              required
            >
              <ToolSelect
                id="software-category"
                className="border-slate-500! bg-white"
                value={applicationCategory}
                onValueChange={setApplicationCategory}
                options={categories.map((category) => [
                  category,
                  category.replace("Application", ""),
                ])}
              />
            </ToolField>
            <ToolField htmlFor="software-os" label="Operating system" required>
              <Input
                id="software-os"
                value={operatingSystem}
                onChange={(event) => setOperatingSystem(event.target.value)}
                className={inputClassName}
                placeholder="Web, iOS, Android"
              />
            </ToolField>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <ToolField
              htmlFor="software-price"
              label="Starting price"
              hint="Use 0 for free"
              error={price.trim() ? issues.price : undefined}
              required
            >
              <Input
                id="software-price"
                placeholder="0.00"
                type="number"
                min="0"
                step="0.01"
                aria-invalid={Boolean(price.trim() && issues.price)}
                aria-describedby={
                  price.trim() && issues.price
                    ? "software-price-error"
                    : undefined
                }
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className={inputClassName}
              />
            </ToolField>
            <ToolField
              htmlFor="software-currency"
              label="Currency"
              hint="Three-letter ISO code"
              error={currency.trim() ? issues.currency : undefined}
              required
            >
              <Input
                id="software-currency"
                aria-invalid={Boolean(currency.trim() && issues.currency)}
                aria-describedby={
                  currency.trim() && issues.currency
                    ? "software-currency-error"
                    : undefined
                }
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                className={inputClassName}
                maxLength={3}
                placeholder="USD"
              />
            </ToolField>
          </div>
        </div>
      </ToolInputPanel>
      {Boolean(
        name.trim() ||
        description.trim() ||
        url.trim() ||
        price.trim() ||
        currency.trim(),
      ) && (
        <div className="space-y-6" aria-live="polite">
          <ToolPanel
            id="software-schema-summary"
            title="Markup summary"
            description="Check these properties against the visible product page before publishing."
            action={
              <ToolStatusBadge tone={isComplete ? "good" : "warning"}>
                {isComplete ? "Ready to review" : "Needs details"}
              </ToolStatusBadge>
            }
          >
            <div className="tool-metrics">
              <ToolMetric
                label="Required fields"
                value={`${completeCount}/${requiredFields.length}`}
                detail="Name, description, URL, category, OS, price, and currency"
              />
              <ToolMetric
                label="Offer"
                value={price === "0" ? "Free" : price || "Not set"}
                detail={
                  price
                    ? currency.toUpperCase() || "Add currency"
                    : "Required for Google"
                }
              />
              <ToolMetric
                label="Schema type"
                value="Software"
                detail="SoftwareApplication"
              />
            </div>
          </ToolPanel>

          {!isComplete && (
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
          {isComplete && (
            <ToolPanel
              id="software-schema-code"
              title="SoftwareApplication JSON-LD"
              description="Paste the script into the product page that describes this application."
              action={
                <DownloadTextButton
                  content={json}
                  filename="software-application-schema.json"
                  label="Download JSON"
                  mimeType="application/ld+json;charset=utf-8"
                />
              }
            >
              <CopyableCode code={script} label="JSON-LD script" />
            </ToolPanel>
          )}
        </div>
      )}
    </ToolWorkspaceGrid>
  )
}
