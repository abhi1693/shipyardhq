BEGIN;

INSERT INTO "PlanFeature" ("id", "key", "name", "displayName", "description", "createdAt", "updatedAt")
VALUES (
  'plan_feature_hero_weekly_spot', 'heroWeeklySpot',
  'Weekly homepage sponsor spot', 'Weekly homepage sponsor card',
  'Displays your product above the homepage launch feed while your placement is active.',
  now(), now()
)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "Plan" (
  "id", "slug", "name", "description", "type", "price", "boostForDays",
  "paymentFrequencyCount", "paymentFrequencyInterval", "createdAt", "updatedAt"
)
VALUES (
  'plan_weekly_sponsor', 'weekly-sponsor', 'Weekly sponsorship',
  'A sponsor card above the homepage launch feed, billed weekly until canceled.',
  'recurring_price', 4900, 7, 1, 'week', now(), now()
)
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "PlanFeatureAssignment" ("id", "planId", "featureId", "enabled", "createdAt", "updatedAt")
SELECT md5(p."id" || ':heroWeeklySpot'), p."id", f."id", true, now(), now()
FROM "Plan" p
CROSS JOIN "PlanFeature" f
WHERE p."slug" IN ('pro', 'pro-recurring', 'weekly-sponsor') AND f."key" = 'heroWeeklySpot'
ON CONFLICT ("planId", "featureId") DO UPDATE
SET "enabled" = true, "updatedAt" = now();

COMMIT;
