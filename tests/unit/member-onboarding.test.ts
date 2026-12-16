import { beforeEach, expect, it, vi } from "vitest"
import { completeOnboarding } from "@/actions/member/onboarding/actions"
import { onboardingDestination } from "@/lib/auth/onboarding"

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  update: vi.fn(),
  active: vi.fn(),
  invalidate: vi.fn(),
  refresh: vi.fn(),
}))
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }))
vi.mock("@/lib/prisma", () => ({
  default: {
    user: { updateManyAndReturn: mocks.update, findFirst: mocks.active },
  },
}))
vi.mock("@/lib/server/userStatus", () => ({
  invalidateActiveUserCache: mocks.invalidate,
  INACTIVE_ACCOUNT_MESSAGE: "Inactive",
}))
vi.mock("@/lib/cache/revalidate", () => ({ revalidateUser: mocks.refresh }))
vi.mock("next/navigation", () => ({
  RedirectType: { replace: "replace" },
  redirect: (path: string) => {
    throw new Error("redirect " + path)
  },
}))

const submit = (data: FormData) =>
  completeOnboarding(undefined, false, "", data)
function answers(intent = "launch-product", source = "friend") {
  const data = new FormData()
  data.set("roleIntent", intent)
  data.set("heardFrom", source)
  return data
}
beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth.mockResolvedValue({ userId: "local" })
})
it.each([
  ["", "friend"],
  ["other", "google"],
  ["explore", "constructor"],
  ["explore", "unknown"],
])("rejects unrecognized answers %s and %s", async (intent, source) => {
  expect(await submit(answers(intent, source))).toMatch(/Choose/)
  expect(mocks.update).not.toHaveBeenCalled()
})
it("rejects duplicate fields, non-text answers and signed-out submissions", async () => {
  const data = answers()
  data.append("heardFrom", "google")
  expect(await submit(data)).toMatch(/Choose/)
  data.set("heardFrom", new File([], "file"))
  expect(await submit(data)).toMatch(/Choose/)
  mocks.auth.mockResolvedValue({})
  expect(await submit(answers())).toMatch(/Sign in/)
  expect(mocks.update).not.toHaveBeenCalled()
})
it("only records the first valid submission for the signed-in active member", async () => {
  mocks.update.mockResolvedValueOnce([{ id: "u" }]).mockResolvedValue([])
  mocks.active.mockResolvedValueOnce({ id: "u" })
  await expect(submit(answers())).rejects.toThrow(
    "redirect /member/products/add",
  )
  expect(mocks.update).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { clerkId: "local", status: "active", onboardedAt: null },
      data: {
        roleIntent: "launch-product",
        heardFrom: "friend",
        onboardedAt: expect.any(Date),
      },
    }),
  )
  await expect(submit(answers("explore"))).rejects.toThrow("redirect /browse")
  expect(await submit(answers())).toBe("Inactive")
  expect(mocks.invalidate).toHaveBeenCalledTimes(1)
  expect(mocks.refresh).toHaveBeenCalledTimes(1)
})
it("resumes deep links while excluding unsafe and recursive onboarding targets", () => {
  for (const raw of [
    "//outsider.test",
    "/\\outsider.test",
    "https://outsider.test",
    "/member/onboarding",
    "/member/a/../onboarding",
    "/member/..//outsider.test",
  ]) {
    expect(onboardingDestination(raw, "explore", true)).toBe("/browse")
  }
  expect(onboardingDestination()).toBe("/member/products")
  expect(onboardingDestination("/member/products", "launch-product")).toBe(
    "/member/products/add",
  )
  expect(onboardingDestination("/member/products?status=deleted")).toBe(
    "/member/products?status=deleted",
  )
  const target = "/member/products/add?websiteUrl=https%3A%2F%2Fdemo.test"
  expect(onboardingDestination(target, "explore")).toBe(target)
  expect(onboardingDestination("/member/overview", "launch-product")).toBe(
    "/member/products/add",
  )
  expect(onboardingDestination("/products/example", "explore", true)).toBe(
    "/products/example",
  )
})
