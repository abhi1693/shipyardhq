BEGIN;

UPDATE "PlanFeature"
SET "displayName" = 'Featured partner in the homepage launch grid',
    "description" = 'Features your product in the homepage launch grid while the placement is active.',
    "updatedAt" = now()
WHERE "key" = 'homepageFeaturedPartner';

INSERT INTO "Plan" ("id", "slug", "name", "description", "type", "price", "boostForDays", "createdAt", "updatedAt")
SELECT 'plan_homepage_featured_partner_' || position, slug,
       'Featured partner after product ' || position,
       'Seven days in the homepage launch grid after product ' || position || '.',
       'one_time_price', cents, 7, now(), now()
FROM (VALUES (4, 'featured-partner', 2499), (12, 'featured-partner-12', 1999),
             (20, 'featured-partner-20', 999), (30, 'featured-partner-30', 499)) AS slots(position, slug, cents)
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name", "description" = EXCLUDED."description", "updatedAt" = now();

INSERT INTO "PlanFeatureAssignment" ("id", "planId", "featureId", "enabled", "createdAt", "updatedAt")
SELECT md5(p.id || ':homepageFeaturedPartner'), p.id, f.id, true, now(), now()
FROM "Plan" p JOIN "PlanFeature" f ON f.key = 'homepageFeaturedPartner'
WHERE p.slug IN ('featured-partner-12', 'featured-partner-20', 'featured-partner-30')
ON CONFLICT ("planId", "featureId") DO NOTHING;

COMMIT;
