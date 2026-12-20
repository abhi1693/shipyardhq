import type { Prisma } from "@/lib/vendor/prisma/client"

// The database erases each detached login in the same statement. The regular
// Shipyard worker never needs to read ciphertext or hold the encryption key.
export function expireCampaignInboxes(
  db: Prisma.TransactionClient,
  now = new Date(),
) {
  return db.submissionCampaign.updateMany({
    where: { mailbox: { is: { expiresAt: { lte: now } } } },
    data: { mailboxId: null },
  })
}
