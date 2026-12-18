BEGIN;

INSERT INTO "PlanFeature" ("id", "key", "name", "displayName", "description", "createdAt", "updatedAt")
VALUES ('plan_feature_homepage_featured_partner', 'homepageFeaturedPartner', 'Homepage featured partner',
  'Featured partner in the homepage sidebar', 'Features your product beside the homepage launch list while the placement is active.', now(), now())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "Plan" ("id", "slug", "name", "description", "type", "price", "boostForDays", "createdAt", "updatedAt")
VALUES ('plan_homepage_featured_partner', 'featured-partner', 'Featured partner',
  'One week in the featured partner rotation beside the homepage launch list.', 'one_time_price', 2499, 7, now(), now())
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "PlanFeatureAssignment" ("id", "planId", "featureId", "enabled", "createdAt", "updatedAt")
SELECT md5(p.id || ':homepageFeaturedPartner'), p.id, f.id, true, now(), now()
FROM "Plan" p
JOIN "PlanFeature" f ON f.key = 'homepageFeaturedPartner'
WHERE p.slug = 'featured-partner' OR EXISTS (
  SELECT 1 FROM "PlanFeatureAssignment" a JOIN "PlanFeature" existing ON existing.id = a."featureId"
  WHERE a."planId" = p.id AND a.enabled AND existing.key = 'partnerSpotlight'
)
ON CONFLICT ("planId", "featureId") DO NOTHING;

COMMIT;
