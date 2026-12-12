vi.mock("server-only", () => ({}))
import { afterEach, expect, it, vi } from "vitest"
import {
  productPageText,
  reviewDescription,
} from "@/lib/productWizard/description"
import { POST } from "@/app/api/products/autofill/route"

const create = vi.hoisted(() => vi.fn())
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "member" }),
}))
vi.mock("@/lib/server/userStatus", () => ({
  getActiveUserByClerkId: async () => ({ id: "user" }),
}))
vi.mock("@/lib/server/openai", () => ({
  getOpenAIClient: () => ({ responses: { create } }),
}))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

const source =
  "When a student cancels, the next person on the waitlist gets a text and has 15 minutes to claim the spot."
const text =
  "A cancellation opens a 15-minute booking window for the first student on the waitlist. They get a text with the offer."
const evidence = ["the next person on the waitlist gets a text"]
it("keeps relevant paragraphs and removes menus, duplicate text and scripts", () => {
  expect(
    productPageText(
      "<nav>Links</nav><main><h2>Files</h2><p>PNG &amp; JPG</p><p>PNG &amp; JPG</p><script>hidden</script></main><footer>Sign up</footer>",
    ),
  ).toBe("Files\nPNG & JPG")
})
it("accepts different types of specific copy", () => {
  expect(reviewDescription(text, evidence, [source])).toBe(text)
  expect(
    reviewDescription(
      "FrameCrop exports both crops from one focal point, without uploading your photos.",
      ["Files stay on your Mac"],
      ["Files stay on your Mac. Choose a focal point once for both crops."],
    ),
  ).toMatch(/FrameCrop/)
})
it("allows specific Markdown subheadings and emphasis", () => {
  const profile =
    text +
    "\n\n### Filling a cancelled lesson\n\nThe **text message** goes to the first student in line."
  expect(reviewDescription(profile, evidence, [source])).toBe(profile)
})
it.each([
  "# A cancelled lesson",
  "### Key Features",
  source,
  "## Key Features\n- Book lessons",
  "**Target Audience**\nTeachers",
  "Pricing details are unavailable.",
  "Fill a class in 30 minutes.",
  "[Try now](https://example.com)",
])("declines copied, templated or unsupported text %s", (value) => {
  expect(reviewDescription(value, evidence, [source])).toBeUndefined()
})
it("rejects missing evidence and invented quotes", () => {
  expect(reviewDescription(text, [], [source])).toBeUndefined()
  expect(
    reviewDescription(text, [...evidence, "Offers refunds"], [source]),
  ).toBeUndefined()
})
async function generate(output: object, options: object = {}) {
  vi.stubEnv("OPENAI_API_KEY", "test")
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async (url: string) =>
        new Response(
          url.endsWith("/pricing")
            ? "<main>Paid placement costs $99 for fourteen days</main>"
            : "<main>Calendar for lessons</main>",
          {
            headers: { "Content-Type": "text/html" },
          },
        ),
    ),
  )
  create.mockResolvedValue({ output: [], output_text: JSON.stringify(output) })
  const response = await POST(
    new Request("https://example.test/api/products/autofill", {
      method: "POST",
      body: JSON.stringify({ url: "https://example.test", ...options }),
    }),
  )
  return response.json()
}
it("uses maker details as evidence without returning unrelated autofill fields", async () => {
  const result = await generate(
    { name: "Calendar", description: text, descriptionEvidence: evidence },
    { descriptionOnly: true, descriptionGuidance: source },
  )
  expect(result.suggestion).toEqual({ description: text })
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(create.mock.calls[0][0].input[1].content).toContain(source)
})
it("keeps the other fields on sparse sites without inventing a description", async () => {
  const result = await generate({
    name: "Calendar",
    description: text,
    descriptionEvidence: evidence,
  })
  expect(result.suggestion.name).toBe("Calendar")
  expect(result.suggestion.description).toBeUndefined()
  expect(result.needsProductDetails).toBe(true)
})

it("separates pricing from product evidence and uses the low-latency model", async () => {
  await generate({ name: "Calendar" })
  const request = create.mock.calls[0][0]
  expect(request).toMatchObject({
    model: "gpt-6-luna",
    reasoning: { effort: "none" },
    store: false,
  })
  const content = request.input[1].content
  expect(content).not.toContain("Paid placement")
  expect(JSON.parse(content).pricingSignals.listedPrices).toContain("$99")
  expect(JSON.parse(content).descriptionSources.page).toBe(
    "Calendar for lessons",
  )
})

it("preserves paragraph breaks and verifies every source excerpt", async () => {
  const quotes = [
    "student cancels",
    "the next person",
    "gets a text",
    "to claim the spot",
  ]
  const paragraphs = [
    "A cancellation gives the next student on the waitlist a chance to book.",
    "The invitation arrives by text. The student has 15 minutes to take the opening.",
  ]
  const result = await generate(
    { description: paragraphs, descriptionEvidence: quotes },
    { descriptionOnly: true, descriptionGuidance: source },
  )
  expect(result.suggestion.description).toBe(paragraphs.join("\n\n"))
  expect(
    reviewDescription(text, [...quotes, "not supported"], [source]),
  ).toBeUndefined()
})
it("excludes copied or repeated paragraphs even when the rest is original", () => {
  expect(
    reviewDescription(source + "\n\n" + text, evidence, [source]),
  ).toBeUndefined()
  expect(
    reviewDescription(text + "\n\n" + text, evidence, [source]),
  ).toBeUndefined()
})

it("checks evidence against the maker’s answers separately from the existing draft", async () => {
  const result = await generate(
    { description: text, descriptionEvidence: evidence },
    {
      descriptionOnly: true,
      descriptionGuidance: "Original copy",
      makerAnswers: { workflow: source },
    },
  )
  expect(result.suggestion.description).toBe(text)
  expect(result.needsProductDetails).toBe(false)
  const input = JSON.parse(create.mock.calls[0][0].input[1].content)
  expect(input.descriptionSources.makerAnswers.workflow).toBe(source)
  expect(input.descriptionSources.makerDraft).toBe("Original copy")
})
