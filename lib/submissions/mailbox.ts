import "server-only"
import { createCipheriv, randomBytes, randomUUID } from "node:crypto"
import type { Prisma } from "@/lib/vendor/prisma/client"
import { SubmissionError } from "./errors"
import { INBOX_LIFETIME_DAYS, type InboxInput } from "./input"

const keyVersion = 1

function mailboxKey() {
  const value = process.env.SUBMISSION_MAILBOX_KEY_V1?.trim()
  if (!value) return null
  const key = Buffer.from(value, "base64")
  if (key.length !== 32 || key.toString("base64") !== value) return null
  return key
}

export function inboxConfigured() {
  const key = mailboxKey()
  if (!key) return false
  key.fill(0)
  return true
}

type Scope = { ownerId: string; productId: string; campaignId: string }

function maskAddress(email: string) {
  const [local, host] = email.split("@")
  return local[0] + "•••@" + host[0] + "•••." + host.split(".").at(-1)
}

// The member app can seal a login but never needs to open one. Bind the
// envelope to the campaign and its expiry, including across database copies.
export async function storeInbox(
  db: Prisma.TransactionClient,
  scope: Scope,
  input: InboxInput,
) {
  const key = mailboxKey()
  if (!key)
    throw new SubmissionError(
      "Inbox storage is unavailable. Save the campaign without an inbox and add one later.",
    )
  const createdAt = new Date()
  const expiresAt = new Date(
    createdAt.getTime() + INBOX_LIFETIME_DAYS * 86_400_000,
  )
  const mailboxId = randomUUID()
  const keyRef = randomUUID()
  const nonce = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key, nonce, {
    authTagLength: 16,
  })
  key.fill(0)
  cipher.setAAD(
    Buffer.from(
      JSON.stringify([
        "shipyard.submission-inbox",
        keyVersion,
        keyRef,
        scope.ownerId,
        scope.productId,
        scope.campaignId,
        mailboxId,
        expiresAt.toISOString(),
      ]),
    ),
  )
  const plaintext = Buffer.from(
    JSON.stringify({
      email: input.email,
      username: input.username || input.email,
      password: input.password,
    }),
  )
  let ciphertext: Buffer<ArrayBuffer>
  try {
    ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()])
  } finally {
    plaintext.fill(0)
  }

  await db.submissionMailbox.create({
    data: {
      id: mailboxId,
      ownerId: scope.ownerId,
      provider: "email",
      addressHint: maskAddress(input.email),
      scopes: ["directory_signups", "verification_emails"],
      createdAt,
      expiresAt,
      credentials: {
        create: {
          keyRef,
          keyVersion,
          nonce,
          ciphertext,
          authTag: cipher.getAuthTag(),
          createdAt,
          expiresAt,
          accesses: {
            create: {
              actorId: scope.ownerId,
              purpose: "inbox_saved_v1",
              allowed: true,
            },
          },
        },
      },
    },
    select: { id: true },
  })
  return mailboxId
}
