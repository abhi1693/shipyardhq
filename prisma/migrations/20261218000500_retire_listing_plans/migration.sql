BEGIN;

-- Keep receipts and assignments outside the application schema. Nothing in
-- the new store reads these records or turns old purchases into new units.
CREATE SCHEMA retired_billing;
REVOKE ALL ON SCHEMA retired_billing FROM PUBLIC;
LOCK TABLE "Product", "ProductLaunch", "RewardCatalogItem" IN ACCESS EXCLUSIVE MODE;
CREATE TABLE retired_billing."ListingAssignment" AS
  SELECT id, "planId", "planAssignedAt", "subscriptionId" FROM "Product"
  WHERE "planId" IS NOT NULL OR "planAssignedAt" IS NOT NULL OR "subscriptionId" IS NOT NULL;
CREATE TABLE retired_billing."RewardFeature" AS
  SELECT id, "planFeatureKey" FROM "RewardCatalogItem" WHERE "planFeatureKey" IS NOT NULL;

ALTER TABLE "Product" DROP COLUMN "planId", DROP COLUMN "planAssignedAt", DROP COLUMN "subscriptionId";
ALTER TABLE "RewardCatalogItem" DROP COLUMN "planFeatureKey";

-- Past billing records must not constrain active listings or user deletion.
ALTER TABLE "ProductPlanGrant" DROP CONSTRAINT "ProductPlanGrant_productId_fkey";
ALTER TABLE "PlacementReservation" DROP CONSTRAINT "PlacementReservation_productId_fkey";
ALTER TABLE "UserPlanPurchase" DROP CONSTRAINT "UserPlanPurchase_userId_fkey";
ALTER TABLE "Plan" SET SCHEMA retired_billing;
ALTER TABLE "PlanFeature" SET SCHEMA retired_billing;
ALTER TABLE "PlanFeatureAssignment" SET SCHEMA retired_billing;
ALTER TABLE "UserPlanPurchase" SET SCHEMA retired_billing;
ALTER TABLE "ProductPlanGrant" SET SCHEMA retired_billing;
ALTER TABLE "PlacementReservation" SET SCHEMA retired_billing;
ALTER TYPE "PlanType" SET SCHEMA retired_billing;
ALTER TYPE "TimeInterval" SET SCHEMA retired_billing;
ALTER TYPE "ProductPlanGrantSource" SET SCHEMA retired_billing;
ALTER TYPE "ProductPlanGrantStatus" SET SCHEMA retired_billing;

-- Retain the original history of scheduled and launched appearances, including
-- their UTC dates. Archive payment-only records without creating new launches.
CREATE TABLE retired_billing."LaunchCheckout" AS
  SELECT * FROM "ProductLaunch" WHERE "checkoutId" IS NOT NULL;
UPDATE "ProductLaunch" SET "isRepeat" = true WHERE "checkoutId" IS NOT NULL;
DELETE FROM "ProductLaunch" WHERE state NOT IN ('launched', 'scheduled');
DROP INDEX "ProductLaunch_free_site";
DROP INDEX "ProductLaunch_first";
DROP INDEX "ProductLaunch_scheduled";
DROP INDEX "ProductLaunch_day";
ALTER TABLE "ProductLaunch" DROP CONSTRAINT "ProductLaunch_state_check",
  DROP CONSTRAINT "ProductLaunch_purchase_check",
  DROP COLUMN "checkoutId", DROP COLUMN "externalId", DROP COLUMN price, DROP COLUMN "paymentId";
ALTER TYPE "ProductLaunchState" SET SCHEMA retired_billing;
CREATE TYPE "ProductLaunchState" AS ENUM ('scheduled','launched');
ALTER TABLE "ProductLaunch" ALTER COLUMN state TYPE "ProductLaunchState" USING state::text::"ProductLaunchState";
ALTER TABLE "ProductLaunch" ADD CONSTRAINT "ProductLaunch_state_check" CHECK (
  (state = 'launched' AND "launchedAt" IS NOT NULL AND "launchedAt"::date = "launchDate")
  OR (state = 'scheduled' AND "launchedAt" IS NULL)
);
CREATE UNIQUE INDEX "ProductLaunch_free_site" ON "ProductLaunch" ("siteKey")
  WHERE NOT "isRepeat" AND (state = 'launched' OR "productId" IS NOT NULL);
CREATE UNIQUE INDEX "ProductLaunch_first" ON "ProductLaunch" ("productId") WHERE NOT "isRepeat";
CREATE UNIQUE INDEX "ProductLaunch_scheduled" ON "ProductLaunch" ("productId") WHERE state = 'scheduled';
CREATE UNIQUE INDEX "ProductLaunch_day" ON "ProductLaunch" ("productId", "launchDate");
COMMIT;
