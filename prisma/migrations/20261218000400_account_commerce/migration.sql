BEGIN;
-- CreateEnum
CREATE TYPE "CommerceOrderState" AS ENUM ('pending', 'paid', 'held', 'reversed');

-- CreateEnum
CREATE TYPE "AdReview" AS ENUM ('pending', 'approved', 'declined', 'cancelled');

-- AlterTable
ALTER TABLE "SubmissionTarget" ADD COLUMN     "commerceUseId" TEXT;

-- AlterTable
ALTER TABLE "BlogPost" ADD COLUMN     "commerceUseId" TEXT;

-- CreateTable
CREATE TABLE "CommerceOffer" (
    "sku" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "units" INTEGER NOT NULL DEFAULT 1,
    "days" INTEGER NOT NULL DEFAULT 0,
    "capacity" INTEGER NOT NULL DEFAULT 0,
    "externalId" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommerceOffer_pkey" PRIMARY KEY ("sku")
);

-- CreateTable
CREATE TABLE "CommerceOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "attempt" TEXT NOT NULL,
    "state" "CommerceOrderState" NOT NULL DEFAULT 'pending',
    "totalCents" INTEGER NOT NULL,
    "sessionId" TEXT,
    "paymentId" TEXT,
    "providerMode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommerceOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommerceLine" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "externalId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "units" INTEGER NOT NULL,
    "days" INTEGER NOT NULL,

    CONSTRAINT "CommerceLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommerceUse" (
    "id" TEXT NOT NULL,
    "lineId" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,
    "productId" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "returnedAt" TIMESTAMP(3),
    "reason" TEXT,

    CONSTRAINT "CommerceUse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdCampaign" (
    "id" TEXT NOT NULL,
    "useId" TEXT NOT NULL,
    "productId" TEXT,
    "sku" TEXT NOT NULL,
    "target" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "creative" JSONB NOT NULL,
    "status" "AdReview" NOT NULL DEFAULT 'pending',
    "reviewedBy" TEXT,
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdMetric" (
    "campaignId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "visitor" TEXT NOT NULL,
    "viewed" BOOLEAN NOT NULL DEFAULT false,
    "clicked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "AdMetric_pkey" PRIMARY KEY ("campaignId","day","visitor")
);

-- CreateTable
CREATE TABLE "CommerceAudit" (
    "id" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "detail" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommerceAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CommerceOffer_externalId_key" ON "CommerceOffer"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "CommerceOrder_sessionId_key" ON "CommerceOrder"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "CommerceOrder_paymentId_key" ON "CommerceOrder"("paymentId");

-- CreateIndex
CREATE INDEX "CommerceOrder_userId_state_createdAt_idx" ON "CommerceOrder"("userId", "state", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommerceOrder_userId_attempt_key" ON "CommerceOrder"("userId", "attempt");

-- CreateIndex
CREATE INDEX "CommerceLine_sku_idx" ON "CommerceLine"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "CommerceLine_orderId_sku_key" ON "CommerceLine"("orderId", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "CommerceUse_reference_key" ON "CommerceUse"("reference");

-- CreateIndex
CREATE INDEX "CommerceUse_lineId_returnedAt_idx" ON "CommerceUse"("lineId", "returnedAt");

-- CreateIndex
CREATE INDEX "CommerceUse_productId_idx" ON "CommerceUse"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "AdCampaign_useId_key" ON "AdCampaign"("useId");

-- CreateIndex
CREATE INDEX "AdCampaign_sku_target_startsAt_endsAt_idx" ON "AdCampaign"("sku", "target", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "AdCampaign_productId_endsAt_idx" ON "AdCampaign"("productId", "endsAt");

-- CreateIndex
CREATE INDEX "AdCampaign_status_startsAt_idx" ON "AdCampaign"("status", "startsAt");

-- CreateIndex
CREATE INDEX "CommerceAudit_subject_createdAt_idx" ON "CommerceAudit"("subject", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubmissionTarget_commerceUseId_key" ON "SubmissionTarget"("commerceUseId");

-- CreateIndex
CREATE UNIQUE INDEX "BlogPost_commerceUseId_key" ON "BlogPost"("commerceUseId");

-- AddForeignKey
ALTER TABLE "SubmissionTarget" ADD CONSTRAINT "SubmissionTarget_commerceUseId_fkey" FOREIGN KEY ("commerceUseId") REFERENCES "CommerceUse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogPost" ADD CONSTRAINT "BlogPost_commerceUseId_fkey" FOREIGN KEY ("commerceUseId") REFERENCES "CommerceUse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommerceOrder" ADD CONSTRAINT "CommerceOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommerceLine" ADD CONSTRAINT "CommerceLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "CommerceOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommerceLine" ADD CONSTRAINT "CommerceLine_sku_fkey" FOREIGN KEY ("sku") REFERENCES "CommerceOffer"("sku") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommerceUse" ADD CONSTRAINT "CommerceUse_lineId_fkey" FOREIGN KEY ("lineId") REFERENCES "CommerceLine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdCampaign" ADD CONSTRAINT "AdCampaign_useId_fkey" FOREIGN KEY ("useId") REFERENCES "CommerceUse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdCampaign" ADD CONSTRAINT "AdCampaign_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdMetric" ADD CONSTRAINT "AdMetric_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "AdCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "CommerceUse_active_unit" ON "CommerceUse" ("lineId", slot) WHERE "returnedAt" IS NULL;
ALTER TABLE "CommerceUse" ADD CONSTRAINT "positive_slot" CHECK (slot > 0);
ALTER TABLE "CommerceOffer" ADD CONSTRAINT "offer_terms" CHECK (
  "priceCents" > 0 AND units > 0 AND days >= 0 AND capacity >= 0
  AND (NOT enabled OR "externalId" IS NOT NULL)
  AND (sku <> 'billboard' OR capacity = 1)
);
ALTER TABLE "CommerceLine" ADD CONSTRAINT "line_terms" CHECK (
  "priceCents" > 0 AND quantity > 0 AND units > 0 AND days >= 0);
ALTER TABLE "AdCampaign" ADD CONSTRAINT "campaign_schedule" CHECK ("startsAt" < "endsAt" AND position > 0);
CREATE UNIQUE INDEX "AdCampaign_position_start" ON "AdCampaign" (sku, target, position, "startsAt")
  WHERE status IN ('pending','approved');

-- Only initial appearances reserve the domain permanently. The per-product
-- day and scheduled indexes still protect free repeat appearances.
ALTER TABLE "ProductLaunch" ADD COLUMN "isRepeat" BOOLEAN NOT NULL DEFAULT false;
DROP INDEX "ProductLaunch_free_site";
DROP INDEX "ProductLaunch_first";
CREATE UNIQUE INDEX "ProductLaunch_free_site" ON "ProductLaunch" ("siteKey")
  WHERE "checkoutId" IS NULL AND NOT "isRepeat" AND (state = 'launched' OR "productId" IS NOT NULL);
CREATE UNIQUE INDEX "ProductLaunch_first" ON "ProductLaunch" ("productId")
  WHERE "checkoutId" IS NULL AND NOT "isRepeat";

-- Provisional prices. No SKU can take payment until its one-time Dodo product
-- is configured, checked and explicitly enabled by an administrator.
INSERT INTO "CommerceOffer" (sku, "priceCents", units, days, capacity, "updatedAt") VALUES
  ('billboard', 14900, 1, 7, 1, NOW()),
  ('promoted', 1900, 1, 7, 30, NOW()),
  ('homepage', 4900, 1, 7, 3, NOW()),
  ('category', 2900, 1, 7, 3, NOW()),
  ('keyword', 2900, 1, 7, 2, NOW()),
  ('article', 4900, 1, 0, 0, NOW()),
  ('directories', 9900, 25, 0, 0, NOW());
COMMIT;
