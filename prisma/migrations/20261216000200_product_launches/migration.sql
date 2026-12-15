BEGIN;

-- CreateEnum
CREATE TYPE "ProductLaunchState" AS ENUM ('awaiting_payment', 'credit', 'scheduled', 'launched', 'revoked');

-- CreateTable
CREATE TABLE "ProductLaunch" (
    "id" TEXT NOT NULL,
    "productId" TEXT,
    "siteKey" TEXT NOT NULL,
    "state" "ProductLaunchState" NOT NULL,
    "launchDate" DATE NOT NULL,
    "launchedAt" TIMESTAMP(3),
    "checkoutId" TEXT,
    "externalId" TEXT,
    "price" INTEGER,
    "paymentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductLaunch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductLaunch_checkoutId_key" ON "ProductLaunch"("checkoutId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductLaunch_paymentId_key" ON "ProductLaunch"("paymentId");

-- CreateIndex
CREATE INDEX "ProductLaunch_productId_state_launchDate_idx" ON "ProductLaunch"("productId", "state", "launchDate");

-- CreateIndex
CREATE INDEX "ProductLaunch_state_launchDate_productId_idx" ON "ProductLaunch"("state", "launchDate", "productId");

-- CreateIndex
CREATE INDEX "ProductLaunch_siteKey_state_launchDate_idx" ON "ProductLaunch"("siteKey", "state", "launchDate");

-- AddForeignKey
ALTER TABLE "ProductLaunch" ADD CONSTRAINT "ProductLaunch_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- No customer or website details are needed to remember that a deleted
-- listing used its free launch. Keep subdomains distinct and ignore old paths.
CREATE FUNCTION product_launch_site_key(website text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT encode(sha256(convert_to(
    regexp_replace(
      split_part(regexp_replace(lower(trim(website)), '^(https?://)?(www\.)?', ''), '/', 1),
      '(\.+)?(:[0-9]+)?([?#].*)?$', ''
    ), 'UTF8')), 'hex')
$$;

-- Backfill the original date, never migration day. A few legacy sites may
-- have several path-based listings. Preserve each edition and reserve the
-- shared host once, even if any of those listings is later deleted.
WITH existing AS (
  SELECT id, coalesce("publishedAt", "createdAt") AS published,
    product_launch_site_key("websiteUrl") AS site
  FROM "Product" WHERE status IN ('published', 'archived')
)
INSERT INTO "ProductLaunch" (id, "productId", "siteKey", state, "launchDate", "launchedAt")
SELECT gen_random_uuid()::text, id,
  CASE WHEN row_number() OVER (PARTITION BY site ORDER BY published DESC, id) = 1
    THEN site ELSE 'legacy-' || gen_random_uuid()::text END,
  'launched', published::date, published
FROM existing;

ALTER TABLE "ProductLaunch" ADD CONSTRAINT "ProductLaunch_state_check" CHECK (
  (state = 'launched' AND "launchedAt" IS NOT NULL AND "launchedAt"::date = "launchDate")
  OR (state <> 'launched' AND ("launchedAt" IS NULL OR state = 'revoked'))
), ADD CONSTRAINT "ProductLaunch_purchase_check" CHECK (
  ("checkoutId" IS NULL AND "externalId" IS NULL AND price IS NULL AND "paymentId" IS NULL
    AND state IN ('scheduled', 'launched'))
  OR ("checkoutId" IS NOT NULL AND "externalId" IS NOT NULL AND price IS NOT NULL AND price > 0
    AND (("paymentId" IS NULL AND state = 'awaiting_payment')
      OR ("paymentId" IS NOT NULL AND state <> 'awaiting_payment')))
);

CREATE UNIQUE INDEX "ProductLaunch_free_site" ON "ProductLaunch" ("siteKey")
  WHERE "checkoutId" IS NULL AND (state = 'launched' OR "productId" IS NOT NULL);
CREATE UNIQUE INDEX "ProductLaunch_first" ON "ProductLaunch" ("productId")
  WHERE "checkoutId" IS NULL;
CREATE UNIQUE INDEX "ProductLaunch_scheduled" ON "ProductLaunch" ("productId")
  WHERE state = 'scheduled';
CREATE UNIQUE INDEX "ProductLaunch_week" ON "ProductLaunch"
  ("productId", date_trunc('week', "launchDate"::timestamp))
  WHERE state IN ('scheduled', 'launched');

-- Covers free publication, paid plan fulfilment, imports and rolling deploys.
-- An explicit scheduled/paid launch is activated first in the same transaction.
-- Plan changes and repeated status writes must never create another appearance.
CREATE FUNCTION record_initial_product_launch() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  published timestamp := coalesce(NEW."publishedAt", NEW."createdAt");
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status = 'published' THEN RETURN NEW; END IF;
  IF EXISTS (SELECT 1 FROM "ProductLaunch" WHERE "productId" = NEW.id AND "launchedAt" IS NOT NULL) THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM "ProductLaunch" WHERE "productId" = NEW.id AND state = 'scheduled') THEN
    RAISE EXCEPTION 'Scheduled listing is not ready for publication';
  END IF;
  INSERT INTO "ProductLaunch" (id, "productId", "siteKey", state, "launchDate", "launchedAt")
  VALUES (gen_random_uuid()::text, NEW.id, product_launch_site_key(NEW."websiteUrl"), 'launched',
    published::date, published);
  RETURN NEW;
END
$$;
CREATE TRIGGER "Product_initial_launch" AFTER INSERT OR UPDATE OF status ON "Product"
  FOR EACH ROW WHEN (NEW.status = 'published') EXECUTE FUNCTION record_initial_product_launch();

COMMIT;
