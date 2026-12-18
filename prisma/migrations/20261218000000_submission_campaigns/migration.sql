BEGIN;

-- CreateEnum
CREATE TYPE "SubmissionSelection" AS ENUM ('automatic', 'manual');

-- CreateEnum
CREATE TYPE "SubmissionCampaignState" AS ENUM ('pending', 'running', 'paused', 'cancelled', 'completed');

-- CreateEnum
CREATE TYPE "SubmissionExecution" AS ENUM ('pending', 'queued', 'processing', 'blocked', 'waiting', 'finished', 'failed', 'skipped', 'cancelled');

-- CreateEnum
CREATE TYPE "SubmissionOutcome" AS ENUM ('pending', 'submitted', 'published', 'rejected');

-- CreateEnum
CREATE TYPE "SubmissionReview" AS ENUM ('pending', 'awaiting_acceptance', 'changes_requested', 'accepted', 'expired');

-- CreateEnum
CREATE TYPE "SubmissionRequirement" AS ENUM ('badge', 'backlink', 'dns', 'meta_tag', 'file', 'email', 'human_check', 'payment', 'information', 'reconnect');

-- CreateEnum
CREATE TYPE "SubmissionActionState" AS ENUM ('open', 'verifying', 'verified', 'dismissed');

-- CreateEnum
CREATE TYPE "SubmissionDecision" AS ENUM ('changes_requested', 'accepted');

-- CreateTable
CREATE TABLE "SubmissionCampaign" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "mode" "SubmissionSelection" NOT NULL,
    "state" "SubmissionCampaignState" NOT NULL DEFAULT 'pending',
    "snapshot" JSONB NOT NULL,
    "preferences" JSONB NOT NULL,
    "snapshotVersion" INTEGER NOT NULL DEFAULT 1,
    "consentVersion" TEXT,
    "approvedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "closedAt" TIMESTAMPTZ(3),
    "mailboxId" TEXT,

    CONSTRAINT "SubmissionCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionTarget" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "directorySlug" TEXT NOT NULL,
    "terms" JSONB NOT NULL,
    "execution" "SubmissionExecution" NOT NULL DEFAULT 'pending',
    "outcome" "SubmissionOutcome" NOT NULL DEFAULT 'pending',
    "review" "SubmissionReview" NOT NULL DEFAULT 'pending',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "listingUrl" TEXT,
    "receiptUrl" TEXT,
    "nextCheckAt" TIMESTAMPTZ(3),
    "submittedAt" TIMESTAMPTZ(3),
    "publishedAt" TIMESTAMPTZ(3),
    "reviewDueAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "accountId" TEXT,

    CONSTRAINT "SubmissionTarget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionAttempt" (
    "id" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "requestId" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "leaseUntil" TIMESTAMPTZ(3) NOT NULL,
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMPTZ(3),
    "resultCode" TEXT,
    "receiptRef" TEXT,

    CONSTRAINT "SubmissionAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionAction" (
    "id" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "kind" "SubmissionRequirement" NOT NULL,
    "state" "SubmissionActionState" NOT NULL DEFAULT 'open',
    "instructions" TEXT NOT NULL,
    "snippet" TEXT,
    "placementUrl" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMPTZ(3),
    "resolvedAt" TIMESTAMPTZ(3),

    CONSTRAINT "SubmissionAction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionActionVerification" (
    "id" TEXT NOT NULL,
    "actionId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "reasonCode" TEXT,
    "checkedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubmissionActionVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionProof" (
    "id" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "attemptId" TEXT,
    "kind" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "redactedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "removedAt" TIMESTAMPTZ(3),

    CONSTRAINT "SubmissionProof_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionMailbox" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "scopes" TEXT[],
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "disconnectedAt" TIMESTAMPTZ(3),

    CONSTRAINT "SubmissionMailbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionDirectoryAccount" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "directorySlug" TEXT NOT NULL,
    "loginUrl" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "handedOverAt" TIMESTAMPTZ(3),

    CONSTRAINT "SubmissionDirectoryAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionCredential" (
    "id" TEXT NOT NULL,
    "accountId" TEXT,
    "mailboxId" TEXT,
    "ciphertext" BYTEA,
    "keyRef" TEXT,
    "keyVersion" INTEGER,
    "nonce" BYTEA,
    "authTag" BYTEA,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "SubmissionCredential_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionCredentialAccess" (
    "id" TEXT NOT NULL,
    "credentialId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "allowed" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubmissionCredentialAccess_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionAcceptance" (
    "id" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "decision" "SubmissionDecision" NOT NULL,
    "reason" TEXT,
    "acknowledgement" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubmissionAcceptance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionEvent" (
    "id" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "actor" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubmissionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionReminder" (
    "id" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "scheduledAt" TIMESTAMPTZ(3) NOT NULL,
    "deliveredAt" TIMESTAMPTZ(3),
    "cancelledAt" TIMESTAMPTZ(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SubmissionReminder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SubmissionCampaign_productId_ownerId_createdAt_idx" ON "SubmissionCampaign"("productId", "ownerId", "createdAt");

-- CreateIndex
CREATE INDEX "SubmissionCampaign_mailboxId_idx" ON "SubmissionCampaign"("mailboxId");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionCampaign_ownerId_requestId_key" ON "SubmissionCampaign"("ownerId", "requestId");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionCampaign_id_productId_ownerId_key" ON "SubmissionCampaign"("id", "productId", "ownerId");

-- CreateIndex
CREATE INDEX "SubmissionTarget_directorySlug_idx" ON "SubmissionTarget"("directorySlug");

-- CreateIndex
CREATE INDEX "SubmissionTarget_accountId_idx" ON "SubmissionTarget"("accountId");

-- CreateIndex
CREATE INDEX "SubmissionTarget_execution_nextCheckAt_idx" ON "SubmissionTarget"("execution", "nextCheckAt");

-- CreateIndex
CREATE INDEX "SubmissionTarget_ownerId_review_reviewDueAt_idx" ON "SubmissionTarget"("ownerId", "review", "reviewDueAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionTarget_campaignId_directorySlug_key" ON "SubmissionTarget"("campaignId", "directorySlug");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionAttempt_requestId_key" ON "SubmissionAttempt"("requestId");

-- CreateIndex
CREATE INDEX "SubmissionAttempt_finishedAt_leaseUntil_idx" ON "SubmissionAttempt"("finishedAt", "leaseUntil");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionAttempt_targetId_number_key" ON "SubmissionAttempt"("targetId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionAttempt_id_targetId_key" ON "SubmissionAttempt"("id", "targetId");

-- CreateIndex
CREATE INDEX "SubmissionAction_targetId_state_idx" ON "SubmissionAction"("targetId", "state");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionActionVerification_actionId_number_key" ON "SubmissionActionVerification"("actionId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionProof_objectKey_key" ON "SubmissionProof"("objectKey");

-- CreateIndex
CREATE INDEX "SubmissionProof_targetId_createdAt_idx" ON "SubmissionProof"("targetId", "createdAt");

-- CreateIndex
CREATE INDEX "SubmissionProof_removedAt_expiresAt_idx" ON "SubmissionProof"("removedAt", "expiresAt");

-- CreateIndex
CREATE INDEX "SubmissionMailbox_ownerId_disconnectedAt_idx" ON "SubmissionMailbox"("ownerId", "disconnectedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionMailbox_id_ownerId_key" ON "SubmissionMailbox"("id", "ownerId");

-- CreateIndex
CREATE INDEX "SubmissionDirectoryAccount_ownerId_directorySlug_idx" ON "SubmissionDirectoryAccount"("ownerId", "directorySlug");

-- CreateIndex
CREATE INDEX "SubmissionDirectoryAccount_directorySlug_idx" ON "SubmissionDirectoryAccount"("directorySlug");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionDirectoryAccount_id_ownerId_directorySlug_key" ON "SubmissionDirectoryAccount"("id", "ownerId", "directorySlug");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionCredential_keyRef_key" ON "SubmissionCredential"("keyRef");

-- CreateIndex
CREATE INDEX "SubmissionCredential_accountId_idx" ON "SubmissionCredential"("accountId");

-- CreateIndex
CREATE INDEX "SubmissionCredential_mailboxId_idx" ON "SubmissionCredential"("mailboxId");

-- CreateIndex
CREATE INDEX "SubmissionCredential_deletedAt_expiresAt_idx" ON "SubmissionCredential"("deletedAt", "expiresAt");

-- CreateIndex
CREATE INDEX "SubmissionCredentialAccess_credentialId_createdAt_idx" ON "SubmissionCredentialAccess"("credentialId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionAcceptance_targetId_revision_key" ON "SubmissionAcceptance"("targetId", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionEvent_targetId_sequence_key" ON "SubmissionEvent"("targetId", "sequence");

-- CreateIndex
CREATE INDEX "SubmissionReminder_deliveredAt_cancelledAt_scheduledAt_idx" ON "SubmissionReminder"("deliveredAt", "cancelledAt", "scheduledAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionReminder_targetId_kind_scheduledAt_key" ON "SubmissionReminder"("targetId", "kind", "scheduledAt");

-- AddForeignKey
ALTER TABLE "SubmissionCampaign" ADD CONSTRAINT "SubmissionCampaign_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionCampaign" ADD CONSTRAINT "SubmissionCampaign_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionCampaign" ADD CONSTRAINT "SubmissionCampaign_mailboxId_ownerId_fkey" FOREIGN KEY ("mailboxId", "ownerId") REFERENCES "SubmissionMailbox"("id", "ownerId") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "SubmissionTarget" ADD CONSTRAINT "SubmissionTarget_campaignId_productId_ownerId_fkey" FOREIGN KEY ("campaignId", "productId", "ownerId") REFERENCES "SubmissionCampaign"("id", "productId", "ownerId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionTarget" ADD CONSTRAINT "SubmissionTarget_directorySlug_fkey" FOREIGN KEY ("directorySlug") REFERENCES "SubmissionDirectory"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionTarget" ADD CONSTRAINT "SubmissionTarget_accountId_ownerId_directorySlug_fkey" FOREIGN KEY ("accountId", "ownerId", "directorySlug") REFERENCES "SubmissionDirectoryAccount"("id", "ownerId", "directorySlug") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "SubmissionAttempt" ADD CONSTRAINT "SubmissionAttempt_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "SubmissionTarget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionAction" ADD CONSTRAINT "SubmissionAction_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "SubmissionTarget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionActionVerification" ADD CONSTRAINT "SubmissionActionVerification_actionId_fkey" FOREIGN KEY ("actionId") REFERENCES "SubmissionAction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionProof" ADD CONSTRAINT "SubmissionProof_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "SubmissionTarget"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionProof" ADD CONSTRAINT "SubmissionProof_attemptId_targetId_fkey" FOREIGN KEY ("attemptId", "targetId") REFERENCES "SubmissionAttempt"("id", "targetId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "SubmissionMailbox" ADD CONSTRAINT "SubmissionMailbox_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionDirectoryAccount" ADD CONSTRAINT "SubmissionDirectoryAccount_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionDirectoryAccount" ADD CONSTRAINT "SubmissionDirectoryAccount_directorySlug_fkey" FOREIGN KEY ("directorySlug") REFERENCES "SubmissionDirectory"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionCredential" ADD CONSTRAINT "SubmissionCredential_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "SubmissionDirectoryAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionCredential" ADD CONSTRAINT "SubmissionCredential_mailboxId_fkey" FOREIGN KEY ("mailboxId") REFERENCES "SubmissionMailbox"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionCredentialAccess" ADD CONSTRAINT "SubmissionCredentialAccess_credentialId_fkey" FOREIGN KEY ("credentialId") REFERENCES "SubmissionCredential"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionAcceptance" ADD CONSTRAINT "SubmissionAcceptance_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "SubmissionTarget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionEvent" ADD CONSTRAINT "SubmissionEvent_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "SubmissionTarget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionReminder" ADD CONSTRAINT "SubmissionReminder_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "SubmissionTarget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A saved selection is not an authorization to submit.
ALTER TABLE "SubmissionCampaign" ADD CONSTRAINT "SubmissionCampaign_scope" CHECK (
    ("state" <> 'pending' OR ("mailboxId" IS NULL AND "approvedAt" IS NULL AND "consentVersion" IS NULL))
    AND ("state" NOT IN ('running','paused') OR ("approvedAt" IS NOT NULL AND "consentVersion" IS NOT NULL))
    AND (("state" IN ('cancelled', 'completed')) = ("closedAt" IS NOT NULL))
);

CREATE UNIQUE INDEX "SubmissionTarget_one_listing" ON "SubmissionTarget"("productId","directorySlug")
  WHERE "outcome" IN ('published','submitted')
     OR "execution" IN ('pending','queued','processing','blocked','waiting','failed');

ALTER TABLE "SubmissionTarget" ADD CONSTRAINT "SubmissionTarget_publication" CHECK (
    ("outcome" = 'published') = ("publishedAt" IS NOT NULL)
    AND ("review" = 'pending' OR "outcome" = 'published')
    AND ("review" NOT IN ('accepted','expired') OR "execution" = 'finished')
    AND ("execution" <> 'finished' OR "outcome" IN ('published','rejected'))
);

CREATE UNIQUE INDEX "SubmissionAcceptance_final" ON "SubmissionAcceptance"("targetId")
    WHERE "decision" = 'accepted';
ALTER TABLE "SubmissionAcceptance" ADD CONSTRAINT "SubmissionAcceptance_confirmation" CHECK (
    ("decision" = 'accepted' AND "acknowledgement" IS NOT NULL AND "reason" IS NULL)
    OR ("decision" = 'changes_requested' AND "reason" IS NOT NULL AND "acknowledgement" IS NULL)
);

CREATE UNIQUE INDEX "SubmissionAttempt_one_open" ON "SubmissionAttempt"("targetId")
    WHERE "finishedAt" IS NULL;

ALTER TABLE "SubmissionCredential" ADD CONSTRAINT "SubmissionCredential_envelope" CHECK (
    num_nonnulls("mailboxId", "accountId") = 1
    AND "expiresAt" > "createdAt"
    AND ("accountId" IS NULL OR "expiresAt" <= "createdAt" + INTERVAL '1440 hours')
    AND (
        ("deletedAt" IS NULL
         AND num_nonnulls("ciphertext","keyRef","keyVersion","nonce","authTag") = 5
         AND octet_length("nonce") = 12 AND octet_length("authTag") = 16
         AND octet_length("ciphertext") > 0 AND "keyVersion" > 0)
        OR ("deletedAt" IS NOT NULL AND "revokedAt" IS NOT NULL AND "deletedAt" >= "revokedAt"
            AND num_nonnulls("ciphertext","keyRef","keyVersion","nonce","authTag") = 0)
    )
);

COMMIT;
