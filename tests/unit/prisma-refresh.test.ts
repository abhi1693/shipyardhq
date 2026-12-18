// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest"

vi.mock("@/lib/constants", () => ({ IS_PROD: false }))
vi.mock("@next/env", () => ({ loadEnvConfig: vi.fn() }))
vi.mock("@prisma/adapter-pg", () => ({ PrismaPg: class {} }))

afterEach(() => {
  vi.doUnmock("@/lib/vendor/prisma/client")
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
})

it("reuses Prisma until regeneration changes fields on an existing model", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://localhost/test")
  vi.stubGlobal("prisma", undefined)
  vi.stubGlobal("prismaConstructor", undefined)
  const Prisma = { ModelName: { PlacementReservation: "PlacementReservation" } }
  class Original {
    $disconnect = vi.fn().mockResolvedValue(undefined)
  }
  vi.doMock("@/lib/vendor/prisma/client", () => ({
    Prisma,
    PrismaClient: Original,
  }))
  const original = (await import("@/lib/prisma")).default
  vi.resetModules()
  expect((await import("@/lib/prisma")).default).toBe(original)
  expect(original.$disconnect).not.toHaveBeenCalled()

  class Regenerated extends Original {}
  vi.resetModules()
  vi.doMock("@/lib/vendor/prisma/client", () => ({
    Prisma,
    PrismaClient: Regenerated,
  }))
  expect((await import("@/lib/prisma")).default).toBeInstanceOf(Regenerated)
  expect(original.$disconnect).toHaveBeenCalledOnce()
})
