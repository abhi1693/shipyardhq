export type SchemaType =
  | "Organization"
  | "Article"
  | "Product"
  | "FAQPage"
  | "HowTo"
  | "LocalBusiness"
  | "Event"
  | "BreadcrumbList"
  | "JobPosting"

export type SchemaValues = Record<string, string>
export type SchemaIssues = Partial<Record<string, string>>

export function isPublicWebUrl(value: string) {
  try {
    const url = new URL(value)
    return ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname)
  } catch {
    return false
  }
}

export function isNonnegativePrice(value: string) {
  return (
    /^\d+(?:\.\d{1,2})?$/.test(value.trim()) && Number.isFinite(Number(value))
  )
}

export function validateSoftwareApplicationValues(values: SchemaValues) {
  const issues: SchemaIssues = {}
  for (const [field, label] of [
    ["name", "the product name"],
    ["description", "the product description"],
    ["url", "the canonical URL"],
    ["operatingSystem", "the operating system"],
    ["price", "the price (use 0 for free)"],
    ["currency", "the three-letter currency code"],
  ])
    if (!(values[field] ?? "").trim()) issues[field] = `Enter ${label}.`
  if (values.url?.trim() && !isPublicWebUrl(values.url.trim()))
    issues.url = "Enter a full http or https canonical URL."
  if (values.imageUrl?.trim() && !isPublicWebUrl(values.imageUrl.trim()))
    issues.imageUrl = "Enter a full http or https image URL."
  if (values.price?.trim() && !isNonnegativePrice(values.price))
    issues.price = "Enter a nonnegative price with up to two decimal places."
  if (values.currency?.trim() && !/^[A-Za-z]{3}$/.test(values.currency.trim()))
    issues.currency = "Use a three-letter ISO currency code."
  return issues
}

export function validateSchemaValues(type: SchemaType, values: SchemaValues) {
  const issues: SchemaIssues = {}
  const get = (field: string) => (values[field] ?? "").trim()
  const requireField = (field: string, label: string) => {
    if (!get(field)) issues[field] = `Enter ${label}.`
  }
  const checkUrl = (field: string, label: string) => {
    if (get(field) && !isPublicWebUrl(get(field)))
      issues[field] = `Enter a full http or https ${label} URL.`
  }
  const checkPairs = (label: string, checkItemUrl: boolean) => {
    const entries = get("items")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    if (!entries.length) {
      issues.items = `Add at least one ${label}.`
      return
    }
    if (
      entries.some((line) => {
        const [first, ...rest] = line.split("|")
        const second = rest.join("|").trim()
        return (
          !first?.trim() || !second || (checkItemUrl && !isPublicWebUrl(second))
        )
      })
    )
      issues.items = `Use one complete ${label} per line${checkItemUrl ? " with a full URL" : ""}.`
  }

  if (type !== "FAQPage" && type !== "BreadcrumbList")
    requireField("name", type === "JobPosting" ? "the job title" : "a name")
  if (type !== "FAQPage" && type !== "BreadcrumbList") {
    checkUrl("url", "page")
    checkUrl("image", "image")
  }
  if (type === "Organization") {
    requireField("url", "the organization URL")
    if (
      get("items") &&
      get("items")
        .split(/\r?\n/)
        .some((url) => url.trim() && !isPublicWebUrl(url.trim()))
    )
      issues.items = "Use one full social profile URL per line."
  }
  if (type === "Article") {
    requireField("secondary", "the published date")
    requireField("items", "the visible author name")
  }
  if (type === "Product") {
    requireField("items", "the price (use 0 for free)")
    if (get("items") && !isNonnegativePrice(get("items")))
      issues.items = "Enter a nonnegative price with up to two decimal places."
    requireField("currency", "the three-letter currency code")
    if (get("currency") && !/^[A-Za-z]{3}$/.test(get("currency")))
      issues.currency = "Use a three-letter ISO currency code."
  }
  if (type === "FAQPage") checkPairs("Question | Answer pair", false)
  if (type === "HowTo") requireField("items", "at least one step")
  if (type === "LocalBusiness") requireField("tertiary", "the street address")
  if (type === "Event") {
    requireField("secondary", "the start date")
    if (!["online", "offline"].includes(get("attendanceMode")))
      issues.attendanceMode = "Choose the attendance mode."
    requireField("location", "the event location")
    if (get("attendanceMode") === "online")
      checkUrl("location", "online event location")
  }
  if (type === "BreadcrumbList") checkPairs("Label | URL pair", true)
  if (type === "JobPosting") {
    requireField("description", "the job description")
    requireField("secondary", "the posted date")
    requireField("items", "the hiring organization")
    requireField("location", "the job location")
  }
  return issues
}
