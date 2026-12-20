// @vitest-environment node
import { createDecipheriv, randomBytes } from "node:crypto"
import { afterEach, expect, it, vi } from "vitest"
import { inboxInput, changeInboxInput } from "@/lib/submissions/input"
import { inboxConfigured, storeInbox } from "@/lib/submissions/mailbox"
import type { Prisma } from "@/lib/vendor/prisma/client"

vi.mock("server-only", () => ({}))

const scope = { ownerId: "owner", productId: "product", campaignId: "campaign" }
const login = {
  email: "ship@example.org",
  username: "different-inbox-user",
  password: " test-only value ",
  authorized: true,
} as const
const keyName = "SUBMISSION_MAILBOX_KEY_V1"

function setup() {
  const key = randomBytes(32)
  vi.stubEnv(keyName, key.toString("base64"))
  const create = vi.fn()
  const db = {
    submissionMailbox: { create },
  } as unknown as Prisma.TransactionClient
  return { db, create, key }
}

afterEach(() => vi.unstubAllEnvs())

it("requires a complete, authorized inbox and explicit null to remove one", () => {
  const update = { campaignId: "campaign", version: "one" }
  expect(changeInboxInput.safeParse({ ...update, inbox: null }).success).toBe(
    true,
  )
  expect(changeInboxInput.safeParse(update).success).toBe(false)
  for (const patch of [
    { email: "invalid" },
    { password: " " },
    { password: "\0" },
    { password: "x".repeat(1025) },
    { username: "first\nsecond" },
    { authorized: false },
    { authorized: undefined },
    { ownerId: "another" },
    { expiresAt: "future" },
    { mailboxId: "other" },
    { host: "smtp.example.org" },
  ]) {
    expect(inboxInput.safeParse({ ...login, ...patch }).success).toBe(false)
  }
  expect(inboxInput.parse(login)).toEqual(login)
})

it("fails closed before writing if the encryption key is missing or malformed", async () => {
  const { db, create } = setup()
  for (const invalid of [
    undefined,
    "",
    "short",
    randomBytes(16).toString("base64"),
  ]) {
    vi.stubEnv(keyName, invalid)
    expect(inboxConfigured()).toBe(false)
    await expect(storeInbox(db, scope, login)).rejects.toThrow("unavailable")
  }
  expect(create).not.toHaveBeenCalled()
})

it("seals a different 30-day login per campaign and authenticates its scope and expiry", async () => {
  const { db, create, key } = setup()
  expect(inboxConfigured()).toBe(true)
  await storeInbox(db, scope, login)
  await storeInbox(
    db,
    { ...scope, campaignId: "other" },
    { ...login, username: "" },
  )
  for (const secret of [login.email, login.username, login.password])
    expect(JSON.stringify(create.mock.calls)).not.toContain(secret)
  const rows = create.mock.calls.map(([args]) => args.data)
  const first = rows[0].credentials.create
  const second = rows[1].credentials.create
  expect(first.keyRef).not.toEqual(second.keyRef)
  expect(first.nonce).not.toEqual(second.nonce)
  expect(first.nonce).toHaveLength(12)
  expect(first.authTag).toHaveLength(16)
  expect(first.expiresAt.getTime() - first.createdAt.getTime()).toBe(
    30 * 86400000,
  )
  expect(rows[0].expiresAt).toEqual(first.expiresAt)
  expect(rows[0].addressHint).toBe("s•••@e•••.org")
  expect(first.accesses.create).toMatchObject({
    actorId: scope.ownerId,
    allowed: true,
  })
  function decrypt(index: number, campaign: string, expiry?: string) {
    const row = rows[index]
    const credentials = row.credentials.create
    const decipher = createDecipheriv("aes-256-gcm", key, credentials.nonce)
    decipher.setAAD(
      Buffer.from(
        JSON.stringify([
          "shipyard.submission-inbox",
          1,
          credentials.keyRef,
          scope.ownerId,
          scope.productId,
          campaign,
          row.id,
          expiry ?? row.expiresAt.toISOString(),
        ]),
      ),
    )
    decipher.setAuthTag(credentials.authTag)
    return JSON.parse(
      Buffer.concat([
        decipher.update(credentials.ciphertext),
        decipher.final(),
      ]).toString(),
    )
  }
  expect(decrypt(0, scope.campaignId)).toEqual({
    email: login.email,
    username: login.username,
    password: login.password,
  })
  expect(decrypt(1, "other").username).toBe(login.email)
  expect(() => decrypt(0, "other")).toThrow()
  expect(() => decrypt(0, scope.campaignId, "changed")).toThrow()
  first.ciphertext[0] ^= 1
  expect(() => decrypt(0, scope.campaignId)).toThrow()
})
