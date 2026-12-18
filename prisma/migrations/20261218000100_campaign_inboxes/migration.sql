BEGIN;

-- An inbox belongs to one campaign. Saving it grants no execution approval.
ALTER TABLE "SubmissionCampaign" DROP CONSTRAINT "SubmissionCampaign_scope";
ALTER TABLE "SubmissionCampaign" ADD CONSTRAINT "SubmissionCampaign_scope" CHECK (
    ("state" <> 'pending' OR ("approvedAt" IS NULL AND "consentVersion" IS NULL))
    AND ("state" NOT IN ('running','paused') OR ("approvedAt" IS NOT NULL AND "consentVersion" IS NOT NULL))
    AND (("state" IN ('cancelled', 'completed')) = ("closedAt" IS NOT NULL))
    AND ("closedAt" IS NULL OR "mailboxId" IS NULL)
);
DROP INDEX "SubmissionCampaign_mailboxId_idx";
CREATE UNIQUE INDEX "SubmissionCampaign_mailboxId_ownerId_key" ON "SubmissionCampaign"("mailboxId", "ownerId");

ALTER TABLE "SubmissionMailbox" ADD COLUMN "addressHint" TEXT;
ALTER TABLE "SubmissionMailbox" ADD CONSTRAINT "SubmissionMailbox_lifetime" CHECK (
    "expiresAt" > "createdAt" AND "expiresAt" <= "createdAt" + INTERVAL '720 hours'
);
CREATE INDEX "SubmissionMailbox_expiresAt_idx" ON "SubmissionMailbox"("expiresAt");
CREATE UNIQUE INDEX "SubmissionCredential_active_mailbox" ON "SubmissionCredential"("mailboxId")
  WHERE "mailboxId" IS NOT NULL AND "deletedAt" IS NULL;
ALTER TABLE "SubmissionCredential" DROP CONSTRAINT "SubmissionCredential_mailboxId_fkey";
ALTER TABLE "SubmissionCredential" ADD CONSTRAINT "SubmissionCredential_mailboxId_fkey"
  FOREIGN KEY ("mailboxId") REFERENCES "SubmissionMailbox"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Clear the old login on replacement, removal, expiry and campaign deletion
-- (including a cascading product deletion). Keep only the access audit.
CREATE FUNCTION erase_detached_submission_mailbox() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    erased_at timestamptz := clock_timestamp();
BEGIN
    IF TG_OP = 'UPDATE' AND NEW."mailboxId" IS NOT DISTINCT FROM OLD."mailboxId" THEN
        RETURN NULL;
    END IF;

    UPDATE "SubmissionCredential"
       SET "ciphertext" = NULL, "keyRef" = NULL, "keyVersion" = NULL,
           "nonce" = NULL, "authTag" = NULL,
           "revokedAt" = COALESCE("revokedAt", erased_at),
           "deletedAt" = GREATEST("revokedAt", erased_at)
     WHERE "mailboxId" = OLD."mailboxId" AND "deletedAt" IS NULL;
    UPDATE "SubmissionMailbox"
       SET "addressHint" = NULL, "disconnectedAt" = COALESCE("disconnectedAt", erased_at)
     WHERE "id" = OLD."mailboxId" AND "ownerId" = OLD."ownerId";
    RETURN NULL;
END;
$$;

CREATE TRIGGER "SubmissionCampaign_erase_old_mailbox"
    AFTER UPDATE OF "mailboxId" OR DELETE ON "SubmissionCampaign"
    FOR EACH ROW WHEN (OLD."mailboxId" IS NOT NULL)
    EXECUTE FUNCTION erase_detached_submission_mailbox();

COMMIT;
