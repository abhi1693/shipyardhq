ALTER TABLE "CommerceOrder" ADD COLUMN "gaClient" TEXT, ADD COLUMN "gaSession" TEXT;
CREATE TABLE "CommerceAnalytics" (
  "id" TEXT PRIMARY KEY,
  "payload" JSONB,
  "nextAttempt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "CommerceAnalytics_nextAttempt_idx" ON "CommerceAnalytics" ("nextAttempt");
