-- Checkouts and unspent credits do not reserve a date. A refund releases it.
-- Enforce the same product/day boundary used by launch-day scoring.
CREATE UNIQUE INDEX "ProductLaunch_day" ON "ProductLaunch" ("productId", "launchDate")
  WHERE state IN ('scheduled', 'launched');
