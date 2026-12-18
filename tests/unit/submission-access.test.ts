// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  protect: vi.fn(),
  io: vi.fn(),
  headers: vi.fn(),
  transaction: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("404")
  }),
}))
vi.mock("server-only", () => ({}))
vi.mock("@clerk/nextjs/server", () => ({ auth: { protect: mocks.protect } }))
vi.mock("next/cache", () => ({ io: mocks.io, revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: mocks.headers }))
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }))
vi.mock("@/lib/prisma", () => ({
  default: { $transaction: mocks.transaction },
}))
import { readSubmissions } from "@/app/(member)/member/products/[slug]/submissions/access"
import {
  cancelCampaign,
  updateInbox,
} from "@/app/(member)/member/products/[slug]/submissions/actions"
import { SubmissionError } from "@/lib/submissions/campaigns"

beforeEach(() => {
  mocks.protect.mockResolvedValue({ userId: "signed-in" })
  mocks.transaction.mockImplementation((fn) => fn({}))
})
const params = Promise.resolve({ slug: "product" })
afterEach(() => vi.unstubAllEnvs())

it.each([
  ["development", "http://192.168.0.20:3000", true],
  ["development", "http://shipyard.test:3000", true],
  ["production", "http://shipyard.test", false],
  ["production", "http://localhost:3000", false],
  ["production", "https://shipyard.test", true],
  ["development", "file:///tmp/inbox", false],
  ["development", "", false],
] as const)(
  "checks the inbox transport in %s from %s",
  async (mode, origin, allowed) => {
    vi.stubEnv("NODE_ENV", mode)
    mocks.headers.mockResolvedValueOnce(new Headers(origin ? { origin } : {}))
    mocks.transaction.mockResolvedValue(undefined)
    const result = await updateInbox("product", {
      campaignId: "one",
      version: "today",
      inbox: {
        email: "maker@example.org",
        password: "test-only",
        authorized: true,
      },
    })
    expect(mocks.protect).toHaveBeenCalledOnce()
    expect(mocks.transaction).toHaveBeenCalledTimes(allowed ? 1 : 0)
    expect(result.error).toEqual(allowed ? null : "Use HTTPS to save an inbox.")
  },
)

it("allows revocation without transmitting credentials", async () => {
  mocks.transaction.mockResolvedValue(undefined)
  const result = await updateInbox("product", {
    campaignId: "one",
    version: "today",
    inbox: null,
  })
  expect(result.error).toBeNull()
  expect(mocks.headers).not.toHaveBeenCalled()
  expect(mocks.transaction).toHaveBeenCalledOnce()
})

it("suspends before Prisma can generate a transaction UUID even with resolved route params and auth", async () => {
  let release!: () => void
  mocks.io.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      release = resolve
    }),
  )
  const load = vi.fn().mockResolvedValue("member data")
  const pending = readSubmissions(params, load)
  await new Promise((resolve) => setImmediate(resolve))
  expect(mocks.io).toHaveBeenCalledOnce()
  expect(mocks.transaction).not.toHaveBeenCalled()
  release()
  await expect(pending).resolves.toBe("member data")
  expect(load).toHaveBeenCalledWith(
    {},
    { slug: "product", clerkId: "signed-in" },
  )
})

it("does not disclose products to another owner", async () => {
  await expect(
    readSubmissions(params, async () => {
      throw new SubmissionError("unavailable")
    }),
  ).rejects.toThrow("404")
})

it("rejects forged ownership and per-directory state changes before writing", async () => {
  const input = { campaignId: "one", version: "today" }
  for (const invalid of [
    { ...input, ownerId: "other" },
    { ...input, command: "publish" },
    { targetId: "one", revision: 2, command: "accept" },
  ]) {
    expect((await cancelCampaign("product", invalid)).error).toBeTruthy()
  }
  expect(mocks.protect).toHaveBeenCalledTimes(3)
  expect(mocks.transaction).not.toHaveBeenCalled()
})
